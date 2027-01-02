"""The composition root: builds the services of a config entry, and starts and stops them.

- every minute: slots starting now, overrides ending now (scheduler.py);
- full realignment when HA starts, a schedule is activated or the weeks are saved;
- a manual change on a scheduled thermostat becomes a temporary override; a command the
  thermostat applies late (battery valve) does not (manual_changes.py);
- activation rules: their templates are tracked, and a change of their outcome activates a
  schedule (rule_engine.py);
- layers: the conditions of the active schedule's layers are tracked, and the thermostats follow
  those that apply (layers.py);
- scheduled thermostats: kept whatever the cards show, paused or forgotten on purpose; a repair
  proposes to forget one whose entity is gone, a renamed one is followed (thermostat_registry.py).
- whether each thermostat follows its schedule, for the card and a binary sensor; nothing is
  sent because of it (following.py).

The integration calls services with its own contexts: state changes carrying one of them are
its own (not manual changes).
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from datetime import datetime
from typing import Any

from homeassistant.config_entries import SIGNAL_CONFIG_ENTRY_CHANGED, ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import CoreState, Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from ..const import TICK
from ..domain.plan import Forced, ended_overrides
from ..history import TemperatureHistory
from ..store import ChauffageStore
from ..storage.installation import Installation
from ..thermostats.gateway import ThermostatGateway
from .following import Following
from .layers import Layers
from .learner import Learner
from .manual_changes import ManualChanges
from .overrides import OverrideService
from .read_model import SnapshotBuilder
from .rule_engine import RuleEngine
from .schedules import Schedules
from .scheduler import Scheduler
from .settings import Settings
from .thermostat_registry import ThermostatRegistry


class ChauffageRuntime:
    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, store: ChauffageStore, data: dict[str, Any],
                 version: str) -> None:
        self.hass = hass
        self.entry = entry
        self.version = version  # of the integration: a card older than it asks to reload the page
        self.pause = 0.3  # seconds between two thermostats (Zigbee network)
        # A thermostat renamed: the entry reloads to attach its entities to the new id, which
        # follow it meanwhile (their unique ids moved); nothing to add or remove until then
        self.reloading = False

        self.installation = Installation(store, data)
        self.settings = Settings(hass, entry)
        self.gateway = ThermostatGateway(hass, self.installation, self.controls_hvac_mode)
        self.learner = Learner(hass, self.installation, self.controls_hvac_mode)
        self.history = TemperatureHistory(hass)  # measured temperature, for the card
        self.overrides = OverrideService(self)
        self.manual_changes = ManualChanges(self)
        self.scheduler = Scheduler(self)
        self.schedules = Schedules(self)
        self.rules = RuleEngine(self)
        self.layers = Layers(self)
        self.registry = ThermostatRegistry(self)
        self.read_model = SnapshotBuilder(self)
        self.following = Following(self)  # whether each thermostat follows its schedule (#118)
        self._unsubs: list[Callable[[], None]] = []

    def controls_hvac_mode(self, entity_id: str) -> bool:
        """Whether Chauffage controls a thermostat's HVAC mode (#159): its own setting, else the
        house's. The gateway and the learner read the thermostats with it."""
        own = self.installation.own_hvac_mode_control(entity_id)
        return self.settings.hvac_mode_control if own is None else own

    async def async_start(self) -> None:
        self.scheduler.start()
        self._unsubs.append(async_track_time_change(self.hass, self._tick, second=0))
        self._unsubs.append(self.hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, self.registry.registry_updated))
        for reloaded in ("automation_reloaded", "script_reloaded"):
            self._unsubs.append(self.hass.bus.async_listen(reloaded, self.registry.check_planned_preset))
        self._unsubs.append(async_dispatcher_connect(
            self.hass, SIGNAL_CONFIG_ENTRY_CHANGED, self.registry.config_entry_changed))
        self._unsubs.append(self.installation.add_listener(self.following.data_changed))
        self.manual_changes.track()
        for entity_id in self.installation.active:
            self.learner.learn(self.hass.states.get(entity_id))
        if self.hass.state is CoreState.running:
            self.entry.async_create_task(self.hass, self._reloaded(), "chauffage realign")
        else:
            @callback
            def started(_event: Event) -> None:
                self._unsubs.remove(unsub)  # a one-time listener is gone once called
                self.entry.async_create_task(self.hass, self._home_assistant_started(), "chauffage realign")

            unsub = self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, started)
            self._unsubs.append(unsub)

    async def _realign(self) -> None:
        """The rules followed, and every thermostat set to its slot."""
        # The rules: their entities are not all there before
        self.registry.check_missing()
        self.registry.check_planned_preset()  # once the automations and scripts are loaded
        self.rules.track()
        await self.rules.follow()
        self.layers.restart()
        await self.scheduler.apply(Forced("Home Assistant started"))

    async def _reloaded(self) -> None:
        """Chauffage set up or reloaded while Home Assistant runs."""
        await self._realign()
        await self.following.start()

    async def _home_assistant_started(self) -> None:
        """As _reloaded, but the overrides are sent again first: after an unclean stop, Home
        Assistant may restore a state from before the override (#154). Not at a reload of Chauffage: an
        automation may have moved a thermostat away from its override. One that ended meanwhile
        ends at the next minute."""
        await self._realign()
        ended = ended_overrides(self.installation.overrides, dt_util.now())
        overridden = [e for e in self.installation.active if e in self.installation.overrides and e not in ended]
        for i, entity_id in enumerate(overridden):
            if i:
                await asyncio.sleep(self.pause)  # commands spaced out (Zigbee networks)
            await self.scheduler.realign(entity_id, "Home Assistant started")
        await self.following.start()  # once the thermostats are set: no warning before

    @callback
    def async_stop(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        self.manual_changes.stop()
        self.rules.stop()
        self.layers.stop()

    async def _tick(self, now: datetime) -> None:
        await self.scheduler.tick(now)
        await self.following.check()  # once the slots are sent
        self.installation.notify(TICK)
