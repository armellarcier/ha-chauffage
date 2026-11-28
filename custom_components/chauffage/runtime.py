"""The scheduler: replaces the package's two automations.

- every minute: slots starting now, overrides ending now;
- full realignment when HA starts, a schedule is activated or the weeks are saved;
- a manual change on a scheduled thermostat becomes a temporary override; a command the
  thermostat applies late (battery valve) does not;
- activation rules: their templates are tracked, and a change of their outcome activates a
  schedule (a schedule chosen by hand stays until then);
- scheduled thermostats: kept whatever the cards show, paused or forgotten on purpose; a repair
  proposes to forget one whose entity is gone (repairs.py), a renamed one is followed.

The integration calls services with its own contexts: state changes carrying one of them are
its own (not manual changes).
"""

from __future__ import annotations

import asyncio
import copy
import dataclasses
from collections import deque
from collections.abc import Callable
from datetime import datetime, timedelta
import logging
from typing import Any

from homeassistant.components.climate.const import ClimateEntityFeature
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import CoreState, Context, Event, EventStateChangedData, HomeAssistant, State, callback
from homeassistant.exceptions import TemplateError
from homeassistant.helpers.event import (
    TrackTemplate,
    async_track_state_change_event,
    async_track_template_result,
    async_track_time_change,
)
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.state import async_reproduce_state
from homeassistant.helpers.template import Template, result_as_boolean
from homeassistant.util import dt as dt_util

from . import engine, model, repairs
from .history import TemperatureHistory
from .const import (
    ACCESS_LEVELS,
    CONF_ACCESS_LEVEL,
    CONF_HVAC_MODE_CONTROL,
    CONF_MANUAL_OVERRIDE_END,
    CONF_OFF_OVERRIDE_END,
    CONF_OVERRIDE_DURATION,
    CONF_USE_PRESETS,
    CONTROL_KEY,
    DEFAULT_ACCESS_LEVEL,
    DEFAULT_HVAC_MODE_CONTROL,
    DEFAULT_MANUAL_OVERRIDE_END,
    DEFAULT_OFF_OVERRIDE_END,
    DEFAULT_OVERRIDE_DURATION,
    DEFAULT_USE_PRESETS,
    DOMAIN,
    DURATION,
    EVENT_LAYER_ENDED,
    EVENT_LAYER_STARTED,
    EVENT_OVERRIDE_ENDED,
    EVENT_OVERRIDE_END_CHANGED,
    EVENT_OVERRIDE_STARTED,
    EVENT_SCHEDULE_ACTIVATED,
    MANUAL_OVERRIDE_ENDS,
    MAX_MANUAL_OVERRIDE,
    MIN_MANUAL_OVERRIDE,
    NEXT_CHANGE_KEY,
    NEXT_SLOT,
    NO_NEXT_SLOT,
    OVERRIDE_DURATION_MAX,
    OVERRIDE_DURATION_MIN,
    OVERRIDE_DURATION_STEP,
    OVERRIDE_END_KEY,
    OVERRIDE_KEY,
    PLANNED_PRESET_KEY,
    THERMOSTAT_ENTITIES,
    schedule_unique_id,
    thermostat_unique_id,
)
from .store import SAVE_DELAY, ChauffageStore

_LOGGER = logging.getLogger(__name__)

# Listener reasons: "data" (schedules, weeks, presets, overrides changed) or "tick" (every minute)
DATA, TICK = "data", "tick"
# The ids of the entities the cards open changed: the cards are told, nothing else is redone (the
# entities must not be added or removed during a thermostat's rename, which moves them)
ENTITIES = "entities"


class StaleRevision(Exception):
    """Weeks or schedules saved from an outdated copy (edited elsewhere in the meantime)."""


class ThermostatFailed(Exception):
    """The thermostat could not be set to an override's value."""


class ThermostatPaused(model.InvalidData):
    """An override asked for a paused thermostat."""


VTHERM = "versatile_thermostat"  # Versatile Thermostat's integration


def thermostat(state: State | None, vtherm: bool = False, hvac_control: bool = True) -> engine.Thermostat | None:
    """`vtherm`: the entity is a Versatile Thermostat (see Runtime.current). A VTherm is read as
    it was asked (requested_state, #92): off by its window or its auto start/stop, it is still "on" for Chauffage. A VTherm
    without requested_state (before VTherm 10.5) that is off is read as on too: it keeps the
    preset asked while off and starts again on it (#74), so Chauffage neither turns it on nor
    takes it for turned off by hand, as before #91."""
    if state is None:
        return None
    attributes = state.attributes
    presets = attributes.get("preset_modes") or ()
    hvac_mode, preset, temperature = engine.asked(attributes, vtherm)
    current = engine.Thermostat(
        hvac_mode or state.state,
        preset,
        temperature,
        tuple(p for p in (engine.preset_value(p) for p in presets) if p),
        engine.temperature_value(attributes.get("min_temp")),
        engine.temperature_value(attributes.get("max_temp")),
        engine.temperature_value(attributes.get("target_temp_step")),
        vtherm,
        engine.ready(attributes, vtherm),
        tuple(m for m in (engine.preset_value(m) for m in attributes.get("hvac_modes") or ()) if m),
        fan_mode=engine.preset_value(attributes.get("fan_mode")),
        swing_mode=engine.preset_value(attributes.get("swing_mode")),
        swing_horizontal_mode=engine.preset_value(attributes.get("swing_horizontal_mode")),
        supports_range=bool(int(attributes.get("supported_features") or 0) & ClimateEntityFeature.TARGET_TEMPERATURE_RANGE),
        **{key: engine.temperature_value(attributes.get(key)) for key in engine.RANGE_KEYS},
        hvac_control=hvac_control,
    )
    if vtherm and hvac_mode is None and state.state == engine.OFF:
        current = dataclasses.replace(current, state=engine.on_mode(current) or "heat", shown=engine.OFF)
    return current


def device_by_identifier(hass: HomeAssistant, entry: ConfigEntry, identifier: tuple[str, str]) -> dr.DeviceEntry | None:
    """One of the integration's devices, by its identifier."""
    registry = dr.async_get(hass)
    # From Home Assistant 2026.10, identifiers are only unique within a config entry: the
    # lookup by identifiers alone is deprecated (it stops working in 2027.8)
    if hasattr(registry, "async_get_device_by_identifier"):
        return registry.async_get_device_by_identifier(identifier, entry.entry_id)
    return registry.async_get_device(identifiers={identifier})


def _describe(command: engine.Target | dict[str, Any]) -> str:
    """A target, or an override or a command holding one, for the log: "preset_mode eco",
    "temperature 21.5"."""
    target = command["target"] if "target" in command else command
    return ", ".join(f"{key} {value}" for key, value in target.items())


def _kind_and_value(target: engine.Target | None) -> dict[str, Any]:
    """An override's kind and value as the events and the sensors told them before #91, from its
    target: existing automations keep reading them. "preset" or "temperature" as before; an
    override that only sets the HVAC mode says "hvac_mode"; one that sets none of them (the fan,
    the cooling setpoint) says nothing."""
    key = next((key for key in ("preset_mode", "temperature", "hvac_mode") if key in (target or {})), None)
    if key is None:
        return {"kind": None, "value": None}
    return {"kind": "preset" if key == "preset_mode" else key, "value": target[key]}


def _cause(state: State | None) -> str | None:
    return engine.cause(state.attributes, state.state) if state is not None else None


def _end_data(override: dict[str, Any]) -> dict[str, Any]:
    """An override's start and end in local time, and why it ends then if known (a change by
    hand, #83), for the events and the logbook."""
    out = {}
    for key in ("start", "end"):
        if when := engine.parse_datetime(override.get(key)):
            out[key] = dt_util.as_local(when).isoformat()
    if override.get("ends_at"):
        out["ends_at"] = override["ends_at"]
    return out


def _time(iso: str) -> str:
    """Local time of an ISO date, for the log."""
    when = engine.parse_datetime(iso)
    return dt_util.as_local(when).strftime("%H:%M:%S") if when else str(iso)


def _change(before: engine.Thermostat, after: engine.Thermostat) -> str:
    """What changed on a thermostat, for the log: its state, and the preset and the setpoint
    it was asked for, the ones the override is made of (#92)."""
    parts = [after.state]
    if before.preset or after.preset:
        parts.append(f"preset {before.preset} → {after.preset}")
    parts.append(f"setpoint {before.temperature} → {after.temperature}")
    return ", ".join(parts)


class ChauffageRuntime:
    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, store: ChauffageStore, data: dict[str, Any],
                 version: str) -> None:
        self.hass = hass
        self.entry = entry
        self.store = store
        self.data = data
        self.version = version  # of the integration: a card older than it asks to reload the page
        self.pause = 0.3  # seconds between two thermostats (Zigbee network)
        self._own_contexts: deque[str] = deque(maxlen=500)
        self._lock = asyncio.Lock()
        self._listeners: set[Callable[[str], None]] = set()
        self._unsubs: list[Callable[[], None]] = []
        self._unsub_states: Callable[[], None] | None = None
        self._last_tick: datetime | None = None
        self._retry: set[str] = set()  # thermostats whose last command failed
        self._planned_presets: set[str] = set()  # the deprecated sensors, seen at the last check
        self.history = TemperatureHistory(hass)  # measured temperature, for the card
        self._unsub_rules: Callable[[], None] | None = None
        self.rule_results: list[Any] = []  # each rule now (see render_rule)
        self._unsub_layers: Callable[[], None] | None = None
        self.layers_applying: tuple[str, ...] = ()  # the active schedule's layers that apply, top first
        # A thermostat renamed: the entry reloads to attach its entities to the new id, which
        # follow it meanwhile (their unique ids moved); nothing to add or remove until then
        self.reloading = False

    # ----- life cycle -----

    async def async_start(self) -> None:
        self._last_tick = dt_util.now()  # the realignment below covers the time before
        self._unsubs.append(async_track_time_change(self.hass, self._tick, second=0))
        self._unsubs.append(self.hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, self._registry_updated))
        for reloaded in ("automation_reloaded", "script_reloaded"):
            self._unsubs.append(self.hass.bus.async_listen(reloaded, self._check_planned_preset))
        self._track_thermostats()
        for entity_id in self.active:
            self._learn(self.hass.states.get(entity_id))
        if self.hass.state is CoreState.running:
            self.entry.async_create_task(self.hass, self._started(), "chauffage realign")
        else:
            @callback
            def started(_event: Event) -> None:
                self._unsubs.remove(unsub)  # a one-time listener is gone once called
                self.entry.async_create_task(self.hass, self._started(), "chauffage realign")

            unsub = self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, started)
            self._unsubs.append(unsub)

    async def _started(self) -> None:
        # Thermostats whose entity is gone; the rules: their entities are not all there before
        for entity_id in self.scheduled:
            if self.hass.states.get(entity_id) is None and er.async_get(self.hass).async_get(entity_id) is None:
                repairs.raise_missing(self.hass, entity_id)
        self._check_planned_preset()  # once the automations and scripts are loaded
        self._track_rules()
        await self.follow_rules()
        self._track_layers()
        self.layers_applying = self._layers_that_apply()
        await self.apply(force=True, reason="Home Assistant started")

    @callback
    def async_stop(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        if self._unsub_states:
            self._unsub_states()
            self._unsub_states = None
        if self._unsub_rules:
            self._unsub_rules()
            self._unsub_rules = None
        if self._unsub_layers:
            self._unsub_layers()
            self._unsub_layers = None

    # ----- listeners (entities, websocket) -----

    @callback
    def async_add_listener(self, listener: Callable[[str], None]) -> Callable[[], None]:
        self._listeners.add(listener)
        return lambda: self._listeners.discard(listener)

    @callback
    def _notify(self, reason: str = DATA) -> None:
        for listener in list(self._listeners):
            listener(reason)

    @callback
    def _changed(self) -> None:
        self._save()
        self._notify(DATA)

    @callback
    def _save(self) -> None:
        """Saved, nothing the cards show changed."""
        self.store.async_delay_save(lambda: self.data, SAVE_DELAY)

    # ----- reading -----

    @property
    def override_duration(self) -> int:
        return int(self.entry.options.get(CONF_OVERRIDE_DURATION, DEFAULT_OVERRIDE_DURATION))

    @property
    def manual_override_end(self) -> str:
        """The setting *End of a change by hand*, for every thermostat: DURATION (the default),
        NEXT_SLOT_WITHIN_DURATION or NEXT_SLOT (an unknown value: the default)."""
        end = self.entry.options.get(CONF_MANUAL_OVERRIDE_END)
        return end if end in MANUAL_OVERRIDE_ENDS else DEFAULT_MANUAL_OVERRIDE_END

    def manual_override_end_of(self, entity_id: str) -> str:
        """How a change by hand ends on this thermostat. The same setting for every thermostat
        today: a setting per thermostat would be read here (#83)."""
        return self.manual_override_end

    @property
    def off_override_end(self) -> str:
        """The setting *Turned off* (#91), for a thermostat turned off by hand: the
        same choices, NEXT_SLOT by default (an unknown value: the default)."""
        end = self.entry.options.get(CONF_OFF_OVERRIDE_END)
        return end if end in MANUAL_OVERRIDE_ENDS else DEFAULT_OFF_OVERRIDE_END

    @callback
    def set_override_settings(self, manual_override_end: str | None = None,
                              override_duration: int | None = None, off_override_end: str | None = None) -> None:
        """Changes the settings of overrides in the integration's options, as the options flow
        does: from the configuration entities and the panel. InvalidData for an unknown end or
        a duration out of range or not in whole minutes."""
        options: dict[str, Any] = {}
        for key, end in ((CONF_MANUAL_OVERRIDE_END, manual_override_end), (CONF_OFF_OVERRIDE_END, off_override_end)):
            if end is None:
                continue
            if end not in MANUAL_OVERRIDE_ENDS:
                raise model.InvalidData(f"unknown end of an override: {end}")
            options[key] = end
        if override_duration is not None:
            if (not OVERRIDE_DURATION_MIN <= override_duration <= OVERRIDE_DURATION_MAX
                    or override_duration % OVERRIDE_DURATION_STEP):
                raise model.InvalidData(f"override duration out of range or not in whole minutes: {override_duration}")
            options[CONF_OVERRIDE_DURATION] = int(override_duration)
        if options:
            self.hass.config_entries.async_update_entry(self.entry, options={**self.entry.options, **options})

    @property
    def access_level(self) -> str:
        """What users who are not admins may change (#99): USE (the default), PLAN or SET_UP (an
        unknown value: the default)."""
        level = self.entry.options.get(CONF_ACCESS_LEVEL)
        return level if level in ACCESS_LEVELS else DEFAULT_ACCESS_LEVEL

    @callback
    def set_access_level(self, access_level: str) -> None:
        """From the panel, as the options flow does. InvalidData for an unknown access level."""
        if access_level not in ACCESS_LEVELS:
            raise model.InvalidData(f"unknown access level: {access_level}")
        self.hass.config_entries.async_update_entry(self.entry, options={**self.entry.options, CONF_ACCESS_LEVEL: access_level})

    @callback
    def options_changed(self) -> None:
        """The options changed: the entities and the cards show them again."""
        self._notify(DATA)

    @property
    def retrying(self) -> set[str]:
        """The thermostats whose last command failed, sent again at the next minutes."""
        return set(self._retry)

    @property
    def schedule_ids(self) -> set[str]:
        return {m["id"] for m in self.data["schedules"]}

    def schedule_name(self, schedule_id: str) -> str | None:
        return next((m["name"] for m in self.data["schedules"] if m["id"] == schedule_id), None)

    @property
    def preset_ids(self) -> set[str]:
        return {preset["id"] for preset in self.data["presets"]}

    @property
    def presets_by_id(self) -> dict[str, dict[str, Any]]:
        """The presets by id, in their order."""
        return {preset["id"]: preset for preset in self.data["presets"]}

    @property
    def thermostats(self) -> dict[str, dict[str, Any]]:
        """The thermostats Chauffage knows (model.py): the scheduled ones, and those with only
        values of the presets, set before their weeks."""
        return self.data["thermostats"]

    @property
    def scheduled(self) -> dict[str, dict[str, Any]]:
        """The scheduled thermostats, those with weeks, paused ones included."""
        return {entity_id: t for entity_id, t in self.thermostats.items() if t["weeks"]}

    @property
    def active(self) -> list[str]:
        """The scheduled thermostats Chauffage controls (not paused)."""
        return [entity_id for entity_id, t in self.scheduled.items() if not t["paused"]]

    def is_paused(self, entity_id: str) -> bool:
        return self.thermostats.get(entity_id, {}).get("paused", False)

    @property
    def weeks(self) -> dict[str, dict[str, Any]]:
        """{thermostat: {schedule id: week}}, the thermostats' own dictionaries."""
        return {entity_id: t["weeks"] for entity_id, t in self.scheduled.items()}

    @property
    def mappings(self) -> dict[str, dict[str, Any]]:
        return {entity_id: t["mapping"] for entity_id, t in self.thermostats.items() if t["mapping"]}

    @property
    def learned_temperatures(self) -> dict[str, dict[str, float]]:
        return {entity_id: t["preset_temperatures"] for entity_id, t in self.thermostats.items() if t["preset_temperatures"]}

    def current(self, state: State | None) -> engine.Thermostat | None:
        """What the scheduler needs to know about a thermostat. A Versatile Thermostat is
        recognized by its integration, not by its attributes: VTherm moved some of them (#74).
        It says whether Chauffage controls its HVAC mode (#159)."""
        if state is None:
            return None
        entry = er.async_get(self.hass).async_get(state.entity_id)
        return thermostat(state, entry is not None and entry.platform == VTHERM, self.controls_hvac_mode(state.entity_id))

    @property
    def hvac_mode_control(self) -> bool:
        """The setting *Control the HVAC mode* of the house (#159): on by default."""
        return bool(self.entry.options.get(CONF_HVAC_MODE_CONTROL, DEFAULT_HVAC_MODE_CONTROL))

    def controls_hvac_mode(self, entity_id: str) -> bool:
        """Whether Chauffage controls a thermostat's HVAC mode: its own setting, else the house's."""
        own = self.thermostats.get(entity_id, {}).get(CONF_HVAC_MODE_CONTROL)
        return self.hvac_mode_control if own is None else own

    def hvac_mode_changes(self, value: bool | None, entity_id: str | None = None) -> tuple[list[str], list[dict[str, Any]]]:
        """What setting *Control the HVAC mode* to `value` changes, for the house (`entity_id`
        None) or one thermostat (None: it follows the house): the scheduled thermostats that
        lose the control, and the slots that change in their weeks, in every schedule. A slot
        without a preset is removed ("removed"); a slot that runs in an HVAC mode on the
        thermostat loses it ("hvac_mode_removed")."""
        house = value if entity_id is None else self.hvac_mode_control
        losing = []
        for e, t in self.scheduled.items():
            if entity_id is not None and e != entity_id:
                continue
            own = value if e == entity_id else t.get(CONF_HVAC_MODE_CONTROL)
            if self.controls_hvac_mode(e) and not (house if own is None else own):
                losing.append(e)
        changes = []
        for e in losing:
            state = self.hass.states.get(e)
            current = dataclasses.replace(self.current(state), hvac_control=True) if state is not None else None
            for schedule in self.data["schedules"]:
                for day, slots in enumerate(self.scheduled[e]["weeks"].get(schedule["id"]) or []):
                    for raw in slots:
                        settings = raw[2] if len(raw) > 2 else {}
                        mode = (settings.get("hvac_mode") if raw[1] is None
                                else engine.slot_hvac_mode(settings, current))
                        if mode is None and raw[1] is not None:
                            continue
                        changes.append({"entity_id": e, "schedule": schedule["id"], "day": day, "start": raw[0],
                                        "preset": raw[1], "hvac_mode": mode,
                                        "change": "removed" if raw[1] is None else "hvac_mode_removed"})
        return losing, changes

    async def set_hvac_mode_control(self, value: bool | None, entity_id: str | None = None,
                                    preview: bool = False) -> list[dict[str, Any]]:
        """Sets *Control the HVAC mode* for the house (`entity_id` None) or one thermostat (None:
        it follows the house), from the panel (#159). The thermostats that lose the control get
        their weeks converted (model.without_hvac_modes) and their override without an HVAC mode:
        an off override, left with nothing, ends. `preview`: only says which slots change
        (hvac_mode_changes). Turning the control on converts nothing."""
        if entity_id is None and value is None:
            raise model.InvalidData("the house controls the HVAC mode or not")
        if entity_id is not None and entity_id not in self.scheduled:
            raise model.InvalidData(f"not scheduled: {entity_id}")
        losing, changes = self.hvac_mode_changes(value, entity_id)
        if preview:
            return changes
        preset_ids = list(self.presets_by_id)
        for e in losing:
            weeks = self.thermostats[e]["weeks"]
            for schedule_id, week in weeks.items():
                weeks[schedule_id] = model.without_hvac_modes(week, preset_ids)
            override = self.data["overrides"].get(e)
            if override is not None and "hvac_mode" in override["target"]:
                target = {key: v for key, v in override["target"].items() if key != "hvac_mode"}
                if target:
                    self._keep_override(e, {**override, "target": target}, "panel")
                else:
                    self._drop_override(e, "hvac_mode_not_controlled")
        if losing:
            self._weeks_changed(losing)
            self.data["revision"] += 1
        if entity_id is None:
            self.hass.config_entries.async_update_entry(
                self.entry, options={**self.entry.options, CONF_HVAC_MODE_CONTROL: value})
        elif value is None:
            self.thermostats[entity_id].pop(CONF_HVAC_MODE_CONTROL, None)
        else:
            self.thermostats[entity_id][CONF_HVAC_MODE_CONTROL] = value
        self._changed()
        await self.apply(force=True, reason="HVAC mode control changed")
        return changes

    def _learned(self, entity_id: str, cool: bool = False) -> dict[str, float]:
        """{own preset: temperature} learned from a thermostat. `cool`: while it cooled."""
        key = "cool_preset_temperatures" if cool else "preset_temperatures"
        return self.thermostats.get(entity_id, {}).get(key, {})

    def preset_temperature(self, state: State, preset: str, cool: bool = False) -> float | None:
        """Temperature a thermostat's own preset gives (published, else learned): the one the
        card shows, and the one a manual setpoint is compared with. `cool`: when it cools."""
        return engine.preset_temperature(dict(state.attributes), preset, self._learned(state.entity_id, cool), cool)

    def temperatures_of(self, state: State | None, cool: bool = False) -> dict[str, float]:
        """{own preset: temperature} of a thermostat, for its presets and the learned ones.
        `cool`: what they give when it cools."""
        if state is None:
            return {}
        learned = self._learned(state.entity_id, cool)
        temperatures = {p: self.preset_temperature(state, p, cool) for p in {*thermostat(state).presets, *learned}}
        return {p: t for p, t in temperatures.items() if t is not None}

    def plan(self) -> engine.Plan:
        """What the active thermostats follow: paused ones are left out."""
        return self._plan_of(self.active)

    def _plan_of(self, entity_ids: Any) -> engine.Plan:
        return engine.Plan(
            {entity_id: self.thermostats[entity_id]["weeks"] for entity_id in entity_ids},
            self.data["active_schedule"],
            self.presets_by_id,
            self.mappings,
            self.data["overrides"],
            self.use_presets,
            own_settings={entity_id: own for entity_id in entity_ids if (own := self.own_settings(entity_id))},
            layer_weeks={entity_id: self.thermostats[entity_id]["layer_weeks"] for entity_id in entity_ids},
            layers=self.layers_applying,
        )

    def own_settings(self, entity_id: str) -> dict[str, str]:
        """The fan and the vanes to give back to a thermostat: what it had before a slot or an
        override chose others (docs/decisions.md, "Scheduling"). Only the values it still lists."""
        kept = self.thermostats.get(entity_id, {}).get("own_settings") or {}
        state = self.hass.states.get(entity_id)
        attributes = state.attributes if state is not None else {}
        return {key: value for key, value in kept.items()
                if value in [engine.preset_value(v) for v in attributes.get(f"{key}s") or [value]]}

    def _to_send(self, entity_id: str, target: engine.Target, current: engine.Thermostat, by_user: bool = False) -> engine.Target:
        """An override's target as it is sent (engine.complete). Without an HVAC mode, a thermostat
        that is off is turned on in the HVAC mode of the slot planned now, as the card does."""
        plan = self.plan()
        slot, _ = plan.slot_at(entity_id, dt_util.now())
        planned = plan.target_of(entity_id, slot, current) or {}
        return engine.complete(target, current, by_user, planned.get("hvac_mode"))

    @callback
    def _remember_settings(self, entity_id: str, target: engine.Target) -> None:
        """Before a command changes the fan or the vanes: what the thermostat shows is kept, to
        be given back by the next slot or override that chooses none."""
        t, state = self.thermostats.get(entity_id), self.hass.states.get(entity_id)
        if t is None or state is None:
            return
        kept = t.get("own_settings") or {}
        for key in engine.EQUAL_KEYS:
            shown = engine.preset_value(state.attributes.get(key))
            if key in target and key not in kept and shown not in (None, target[key]):
                t["own_settings"] = kept = {**kept, key: shown}

    @callback
    def _forget_settings(self, entity_id: str, before: engine.Thermostat, after: engine.Thermostat, given_back: bool) -> None:
        """The fan or the vanes changed. Given back by Chauffage (`given_back`): done once the
        thermostat shows them. Changed by hand: they are the user's choice, kept from now on.
        A thermostat that goes offline, or comes back, shows no fan or another one: nothing is
        forgotten then."""
        if engine.ignored(before) or engine.ignored(after):
            return
        t = self.thermostats.get(entity_id) or {}
        kept = dict(t.get("own_settings") or {})
        for key in engine.EQUAL_KEYS:
            shown = getattr(after, key)
            if key in kept and shown != getattr(before, key) and (not given_back or shown == kept[key]):
                del kept[key]
        if kept != (t.get("own_settings") or {}):
            t["own_settings"] = kept
            self._save()

    @property
    def use_presets(self) -> bool:
        return bool(self.entry.options.get(CONF_USE_PRESETS, DEFAULT_USE_PRESETS))

    def targets_of(self, entity_id: str) -> dict[str, dict[str, Any]]:
        """What each preset means for a thermostat, in each HVAC mode (engine.value_on: the
        mapping set by hand, else the default). Without an HVAC mode: an override set to a
        preset keeps the thermostat's own."""
        presets = self.presets_by_id
        mapping = self.thermostats.get(entity_id, {}).get("mapping") or None
        current = self.current(self.hass.states.get(entity_id))
        out = {}
        for preset_id in presets:
            target = engine.resolve(preset_id, presets, mapping, current, self.use_presets)
            if target:
                out[preset_id] = target
        return out

    def preset_temperatures_of(self, entity_id: str, cool: bool = False) -> dict[str, float]:
        """{preset id: temperature} on a thermostat: its own for a temperature, the one its own
        preset gives (published, else learned) for a climate preset; unknown ones left out.
        `cool`: what each preset gives when the thermostat cools: its cooling temperature, else
        what its own preset gives when cooling. A heating temperature is not one."""
        own = self.temperatures_of(self.hass.states.get(entity_id), cool)
        key, own_key = ("cool_temperature", "cool_preset_mode") if cool else ("temperature", "preset_mode")
        temperatures = {p: t.get(key, own.get(t.get(own_key))) for p, t in self.targets_of(entity_id).items()}
        return {p: t for p, t in temperatures.items() if t is not None}

    def snapshot(self) -> dict[str, Any]:
        """Everything the card needs."""
        return {
            "schedules": self.data["schedules"],
            "active_schedule": self.data["active_schedule"],
            "presets": self.data["presets"],
            # cause: why a VTherm protects itself ("window", "auto_start_stop"), None otherwise
            # own_settings: the fan and the vanes it gets back from a slot that sets none
            # hvac_mode_control: its own setting (None: follows the house, #159)
            "thermostats": {e: {"paused": t["paused"], "revision": t["revision"], "cause": self.cause(e),
                                "own_settings": self.own_settings(e),
                                "hvac_mode_control": t.get(CONF_HVAC_MODE_CONTROL)}
                            for e, t in self.scheduled.items()},
            "hvac_mode_control": self.hvac_mode_control,
            "mappings": self.mappings,
            "targets": {e: self.targets_of(e) for e in self.scheduled},
            "weeks": self.weeks,
            "layer_weeks": {e: t["layer_weeks"] for e, t in self.scheduled.items()},
            "layers_applying": list(self.layers_applying),
            "overrides": self.data["overrides"],
            # Every thermostat, those the card shows before they are scheduled too
            "preset_temperatures": {
                state.entity_id: temperatures for state in self.hass.states.async_all("climate")
                if (temperatures := self.temperatures_of(state))
            },
            # What its own presets give when it cools (an air conditioner)
            "cool_preset_temperatures": {
                state.entity_id: temperatures for state in self.hass.states.async_all("climate")
                if (temperatures := self.temperatures_of(state, cool=True))
            },
            "use_presets": self.use_presets,
            "revision": self.data["revision"],
            "override_duration": self.override_duration,
            "manual_override_end": self.manual_override_end,
            "off_override_end": self.off_override_end,
            "access_level": self.access_level,
            "rules": self.data["rules"],
            "default_schedule": self.data["default_schedule"],
            "rule_results": self.rule_results,
            "renamed": self.data["renamed"],
            "planned": self.planned_presets(),
            "version": self.version,
            "schedule_entities": self.schedule_entities(),
            # The cards open the entities and the device they mention (#39)
            "thermostat_entities": self.thermostat_entities(),
            "schedule_select": self.schedule_select(),
            "device_id": self.device_id(),
        }

    def schedule_entities(self) -> dict[str, str]:
        """{schedule id: entity id of its switch}: the card shows the icon chosen for it in HA."""
        registry = er.async_get(self.hass)
        entities = {s: registry.async_get_entity_id("switch", DOMAIN, schedule_unique_id(self.entry.entry_id, s))
                    for s in self.schedule_ids}
        return {s: entity_id for s, entity_id in entities.items() if entity_id}

    def thermostat_entities(self) -> dict[str, dict[str, str]]:
        """{thermostat: {control, override, planned_preset, override_end, next_change: entity id}}: a thermostat
        without a device has no other way to find its entities (named after it, not attached)."""
        registry = er.async_get(self.hass)
        names = {CONTROL_KEY: "control", OVERRIDE_KEY: "override", PLANNED_PRESET_KEY: "planned_preset",
                 OVERRIDE_END_KEY: "override_end", NEXT_CHANGE_KEY: "next_change"}
        out = {}
        for climate in self.scheduled:
            ids = {names[key]: registry.async_get_entity_id(platform, DOMAIN, thermostat_unique_id(
                self.entry.entry_id, climate, key)) for key, platform in THERMOSTAT_ENTITIES.items()}
            out[climate] = {name: entity_id for name, entity_id in ids.items() if entity_id}
        return out

    def device_id(self) -> str | None:
        """The "Chauffage" device holding the global entities."""
        device = device_by_identifier(self.hass, self.entry, (DOMAIN, self.entry.entry_id))
        return device.id if device else None

    def schedule_select(self) -> str | None:
        """The active-schedule select's entity id."""
        return er.async_get(self.hass).async_get_entity_id("select", DOMAIN, f"{self.entry.entry_id}_schedule")

    def _card_entities(self) -> set[str]:
        ids = {*self.schedule_entities().values(), self.schedule_select()}
        for entities in self.thermostat_entities().values():
            ids.update(entities.values())
        return ids

    def cause(self, entity_id: str) -> str | None:
        """Why a thermostat protects itself, when it says it (a VTherm's window, open while it is
        off or heats at the frost setpoint, or its auto start/stop): for the card, which then
        does not read VTherm's attributes."""
        return _cause(self.hass.states.get(entity_id))

    def planned(self, entity_id: str, now: datetime | None = None, thermostat: engine.Thermostat | None = None
                ) -> tuple[engine.Slot | None, engine.Slot | None, datetime | None]:
        """(slot now, next different slot, its start) for a thermostat in the active schedule, with
        the layers that apply.
        The slots as they run on it: on an air conditioner, a slot that says heat does not
        differ from one that says nothing. `thermostat`: the thermostat as read by the caller,
        else read here."""
        week = self._plan_of([entity_id]).week(entity_id) if entity_id in self.scheduled else None
        if not week:
            return None, None, None
        thermostat = thermostat or self.current(self.hass.states.get(entity_id))
        return engine.current_and_next(engine.week_on(week, thermostat), now or dt_util.now())

    def planned_targets(self, entity_id: str, plan: engine.Plan | None = None, now: datetime | None = None,
                        thermostat: engine.Thermostat | None = None) -> dict[str, Any]:
        """What a scheduled thermostat follows now (its preset, its HVAC mode, its target on this
        thermostat), and the next different slot (its preset, its HVAC mode, its start): the
        planned-preset sensor's attributes. The HVAC mode is the slot's: off, fan_only, or heat
        or cool when the thermostat lists it, else None. An off slot and a fan-only slot have no
        preset. `plan`: the one built for a snapshot, else built here. `thermostat`: the thermostat
        as read by the caller, else read here."""
        plan = plan or self.plan()
        thermostat = thermostat or self.current(self.hass.states.get(entity_id))
        current, following, next_start = self.planned(entity_id, now, thermostat)
        target = plan.target_of(entity_id, current, thermostat)
        next_target = plan.target_of(entity_id, following, thermostat)
        return {
            "preset": current.preset if current else None,
            "hvac_mode": target.get("hvac_mode") if target else None,
            "target": target,
            "next_preset": following.preset if following else None,
            "next_hvac_mode": next_target.get("hvac_mode") if next_target else None,
            "next_start": next_start.isoformat() if next_start else None,
        }

    def planned_info(self, entity_id: str, plan: engine.Plan | None = None, now: datetime | None = None) -> dict[str, Any]:
        """planned_targets, and the ends the card's buttons offer (#83, D2): the next slot a
        change made now would end at (*Until the next slot*) and the next morning (*Until
        tomorrow*), computed here, in Home Assistant's time zone, not in the browser's."""
        plan, now = plan or self.plan(), now or dt_util.now()
        thermostat = self.current(self.hass.states.get(entity_id))
        slot = self.next_slot_end(entity_id, thermostat, plan, now)
        tomorrow = self.next_day_slot_end(entity_id, thermostat, plan, now)
        return {
            **self.planned_targets(entity_id, plan, now, thermostat),
            "next_slot_end": slot.isoformat() if slot else None,
            "next_day_slot_end": tomorrow.isoformat() if tomorrow else None,
        }

    def next_change_info(self, entity_id: str, now: datetime | None = None) -> dict[str, Any]:
        """When Chauffage next changes a thermostat, and to what (#82): the end of its override,
        else the next slot that sends something different, within a week. Its Chauffage preset,
        then what the thermostat will have, named like a climate's attributes: its HVAC mode, its
        own preset, its temperature (None when unknown), its range in heat/cool. `start` is None
        when no slot ever changes the thermostat."""
        plan, now = self.plan(), now or dt_util.now()
        thermostat = self.current(self.hass.states.get(entity_id))
        override = self.data["overrides"].get(entity_id)
        if override:
            start = engine.parse_datetime(override.get("end"))
            start = dt_util.as_local(start) if start else None
        else:
            start = plan.next_change(entity_id, now, thermostat, not_before=now, until=now + timedelta(days=8))
        slot = plan.slot_at(entity_id, start)[0] if start else None
        target = plan.target_of(entity_id, slot, thermostat) or {}
        # What it sends, in the slot's HVAC mode: a preset's cooling value in cool, not its heating one
        sent = engine.complete(target, thermostat, planned=target.get("hvac_mode")) if target else {}
        # The HVAC mode sent, or the one the thermostat keeps
        hvac_mode = sent.get("hvac_mode") or (thermostat.state if thermostat is not None and target else None)
        info = {"start": start, "preset": slot.preset if slot else None, "hvac_mode": hvac_mode,
                "preset_mode": sent.get("preset_mode"), "temperature": sent.get("temperature")}
        if all(key in sent for key in engine.RANGE_KEYS):
            info.update({key: sent[key] for key in engine.RANGE_KEYS})
        elif info["temperature"] is None and slot is not None and slot.preset and hvac_mode != "off":
            info["temperature"] = self.preset_temperatures_of(entity_id, hvac_mode == "cool").get(slot.preset)
        return info

    def next_day_slot_end(self, entity_id: str, current: engine.Thermostat | None, plan: engine.Plan | None = None,
                          now: datetime | None = None) -> datetime | None:
        """The next morning, for the end "until tomorrow" of an off override (C4, D2): the first
        slot of today that changes the thermostat's state, if it is still to come, else the first
        one of tomorrow, or of the next day that has one, within a week. A 00:00 slot that
        repeats the evening's does not count. None without one."""
        now, plan = now or dt_util.now(), plan or self.plan()
        for days in range(7):
            start = (now + timedelta(days=days)).replace(hour=0, minute=0, second=0, microsecond=0)
            start = dt_util.as_local(dt_util.as_utc(start))
            when = plan.next_change(entity_id, start - timedelta(minutes=1), current,
                                    not_before=start, until=start + timedelta(days=1))
            if when is not None and dt_util.as_utc(when) > dt_util.as_utc(now):
                return when
        return None

    def planned_presets(self) -> dict[str, dict[str, Any]]:
        """planned_info of every scheduled thermostat, from one plan."""
        plan, now = self.plan(), dt_util.now()
        return {entity_id: self.planned_info(entity_id, plan, now) for entity_id in self.scheduled}

    # ----- writing -----

    def _weeks_changed(self, entity_ids: Any) -> None:
        """New revisions for these thermostats: a copy of their weeks made before is outdated."""
        for entity_id in entity_ids:
            self.thermostats[entity_id]["revision"] += 1

    def _thermostat(self, entity_id: str) -> dict[str, Any]:
        """The thermostat's data, made for a thermostat the card brings: scheduled, active, once
        it has weeks."""
        return self.thermostats.setdefault(entity_id, model.new_thermostat())

    async def save_weeks(self, weeks: Any, revision: int | None = None,
                         revisions: dict[str, int | None] | None = None, layer_weeks: Any = None) -> None:
        """The weeks of the thermostats sent; the others keep theirs: a thermostat a card does
        not show stays scheduled (#27), only forget() drops it. A thermostat keeps its weeks in
        the schedules not sent, and gets the week of a new schedule in those it had none in: a
        scheduled thermostat has a week in every schedule. Saved against the revision of each
        thermostat sent (`revisions`; None: not scheduled when the copy was made), or the global
        one (`revision`, older cards). StaleRevision if one of them changed. `layer_weeks`: the
        thermostats' weeks in layers ({thermostat: {layer id: week}}), the others kept."""
        if revision is not None and revision != self.data["revision"]:
            raise StaleRevision
        normalized = model.normalize_weeks(weeks, self.schedule_ids, self.preset_ids)
        in_layers = model.normalize_layer_weeks(layer_weeks or {}, self.layer_ids, self.preset_ids)
        for entity_id in set(in_layers) - set(normalized) - set(self.scheduled):
            raise model.InvalidData(f"not scheduled: {entity_id}")
        if any(self._renamed_to(entity_id) for entity_id in normalized):
            raise StaleRevision  # a copy holding a former id: reloaded, the card sets it aside
        # A card may list a climate removed from Home Assistant: never schedule a ghost
        registry = er.async_get(self.hass)
        for entity_id in normalized:
            if (entity_id not in self.scheduled and self.hass.states.get(entity_id) is None
                    and registry.async_get(entity_id) is None):
                raise model.InvalidData(f"{entity_id} does not exist")
        if revisions is not None:
            scheduled = self.scheduled
            for entity_id in {*normalized, *in_layers}:
                current = scheduled.get(entity_id, {}).get("revision")
                if revisions.get(entity_id) != current:
                    raise StaleRevision
        # A thermostat whose HVAC mode Chauffage does not control: its slots choose none (#159)
        for entity_id, by_schedule in normalized.items():
            if not self.controls_hvac_mode(entity_id) and any(
                    len(slot) > 2 and "hvac_mode" in slot[2]
                    for week in by_schedule.values() for day in week for slot in day):
                raise model.InvalidData(f"{entity_id}: Chauffage does not control its HVAC mode")
        schedule_ids = [schedule["id"] for schedule in self.data["schedules"]]
        preset_ids = list(self.presets_by_id)
        for entity_id, by_schedule in normalized.items():
            t = self._thermostat(entity_id)
            t["weeks"] = model.complete_weeks({**t["weeks"], **by_schedule}, schedule_ids, preset_ids)
        for entity_id, by_layer in in_layers.items():
            t = self._thermostat(entity_id)
            t["layer_weeks"] = {**t["layer_weeks"], **by_layer}
        self._weeks_changed({*normalized, *in_layers})
        self.data["revision"] += 1
        self._track_thermostats()
        for entity_id in self.active:
            self._learn(self.hass.states.get(entity_id))
        self._changed()
        await self.apply(force=True, reason="weeks saved")

    async def set_paused(self, entity_id: str, paused: bool) -> None:
        """Pause (kept, not controlled, its override dropped and the thermostat left as it is) or
        resume (realigned at once)."""
        if entity_id not in self.scheduled:
            raise model.InvalidData(f"not scheduled: {entity_id}")
        if self.is_paused(entity_id) == paused:
            return
        self.thermostats[entity_id]["paused"] = paused
        if paused:
            self._drop_override(entity_id, "paused")
            self._retry.discard(entity_id)
            self._drop_pending(entity_id)
        self._track_thermostats()
        self._changed()
        if not paused:
            self._learn(self.hass.states.get(entity_id))
            await self.apply(include={entity_id}, reason="resumed after a pause")

    async def forget(self, entity_id: str) -> None:
        """No longer scheduled: its data, override and entities are dropped, the thermostat left
        as it is. A new revision: a card's copy that still holds it must reload before saving."""
        if self.thermostats.pop(entity_id, None) is None:
            raise model.InvalidData(f"not scheduled: {entity_id}")
        self._drop_override(entity_id, "forgotten")
        self._retry.discard(entity_id)
        self._drop_pending(entity_id)
        self.data["renamed"] = {former: e for former, e in self.data["renamed"].items() if e != entity_id}
        repairs.close_missing(self.hass, entity_id)
        self.data["revision"] += 1
        self._track_thermostats()
        self._changed()

    def _renamed_to(self, entity_id: str) -> str | None:
        """The new id of a thermostat renamed from this one, unless the id is taken again."""
        current = self.data["renamed"].get(entity_id)
        if current is None or entity_id in self.thermostats or self.hass.states.get(entity_id) is not None:
            return None
        return current

    @callback
    def _registry_updated(self, event: Event) -> None:
        action, entity_id = event.data.get("action"), event.data.get("entity_id")
        if action == "remove" and entity_id in self.scheduled:
            repairs.raise_missing(self.hass, entity_id)
        elif action == "create" and entity_id in self.scheduled:
            repairs.close_missing(self.hass, entity_id)  # made again with the same id
        elif action == "update" and event.data.get("old_entity_id") in self.thermostats:
            self._renamed(event.data["old_entity_id"], entity_id)
        if action != "remove" and entity_id in self._card_entities():
            self._notify(ENTITIES)  # an entity registered or renamed: the cards show its icon and open it
        entry = er.async_get(self.hass).async_get(entity_id) if entity_id else None
        if entity_id in self._planned_presets or (
                entry is not None and entry.domain == "sensor" and entry.platform == DOMAIN
                and entry.unique_id.endswith(f"_{PLANNED_PRESET_KEY}")):
            self._check_planned_preset()

    @callback
    def _check_planned_preset(self, _event: Event | None = None) -> None:
        """The deprecated *Planned preset* sensors enabled: a repair warns about them. Also when
        the automations or the scripts are reloaded: the repair lists those that use them."""
        registry = er.async_get(self.hass)
        self._planned_presets = {entity_id for entities in self.thermostat_entities().values()
                                 if (entity_id := entities.get("planned_preset"))}
        sensors = [entity_id for entity_id in self._planned_presets
                   if (entry := registry.async_get(entity_id)) is not None and entry.disabled_by is None]
        repairs.check_planned_preset(self.hass, sensors)

    @callback
    def _renamed(self, old: str, new: str) -> None:
        """A thermostat renamed in Home Assistant: its data and override move to the new id
        (`renamed` tells the cards still holding the former one), its entities keep their ids and
        settings (their unique ids follow), and the entry is reloaded to attach them to the new
        id. A new revision: a card's copy of the weeks holds
        the former id. Data still held under the new id (an entity gone, kept in its repair) is
        dropped with its entities: the renamed thermostat is the one that exists."""
        registry = er.async_get(self.hass)
        # Exact unique ids: climate.salon_bas's also start with "<entry>_climate.salon_"
        def unique_id(climate: str, key: str) -> str:
            return thermostat_unique_id(self.entry.entry_id, climate, key)

        if self.thermostats.pop(new, None) is not None:
            for key, platform in THERMOSTAT_ENTITIES.items():
                if entity_id := registry.async_get_entity_id(platform, DOMAIN, unique_id(new, key)):
                    registry.async_remove(entity_id)
            repairs.close_missing(self.hass, new)
        self._drop_override(new, "forgotten")
        self.data["pending"].pop(new, None)
        self.thermostats[new] = self.thermostats.pop(old)
        self._weeks_changed([new])
        if old in self.data["overrides"]:
            self.data["overrides"][new] = self.data["overrides"].pop(old)
        if old in self.data["pending"]:
            self.data["pending"][new] = self.data["pending"].pop(old)
        renamed = self.data["renamed"]
        for former, current in list(renamed.items()):
            if current == old:
                renamed[former] = new
        renamed[old] = new
        renamed.pop(new, None)  # renamed back
        repairs.close_missing(self.hass, old)
        for key, platform in THERMOSTAT_ENTITIES.items():
            entity_id = registry.async_get_entity_id(platform, DOMAIN, unique_id(old, key))
            if entity_id:
                registry.async_update_entity(entity_id, new_unique_id=unique_id(new, key))
        self.data["revision"] += 1
        # Not notified: the entities wait for the reload (see reloading), which saves the data
        self.reloading = True
        self.hass.config_entries.async_schedule_reload(self.entry.entry_id)

    async def set_presets(self, presets: list[Any], replacements: dict[str, str] | None = None) -> None:
        """New list of presets; a removed preset is replaced in the weeks by the preset given
        in `replacements` (it must exist), and its mappings are dropped."""
        taken: set[str] = set()
        new_presets = []
        for preset in presets:
            normalized = model.normalize_preset(preset, taken | self.preset_ids)
            if normalized["id"] in taken:
                raise model.InvalidData(f"duplicate preset: {normalized['id']}")
            taken.add(normalized["id"])
            new_presets.append(normalized)
        if not new_presets:
            raise model.InvalidData("at least one preset is needed")
        for preset in new_presets:
            self._refuse_lost_temperature(preset)
        removed = self.preset_ids - taken
        replacements = replacements or {}
        used = set(model.used_presets(self.weeks))
        for preset_id in removed & used:
            if replacements.get(preset_id) not in taken:
                raise model.InvalidData(f"{preset_id} is used in the weeks: choose a replacement")
        if removed & used:
            # Only the thermostats that used a removed preset: the others' weeks do not change
            affected = {e: w for e, w in self.weeks.items() if removed & set(model.used_presets({e: w}))}
            for by_schedule in affected.values():
                for schedule_id, week in by_schedule.items():
                    by_schedule[schedule_id] = model.normalize_week(
                        [[[slot[0], replacements.get(slot[1], slot[1]), *slot[2:]] for slot in day] for day in week]
                    )
            self._weeks_changed(affected)
            self.data["revision"] += 1
        for t in self.thermostats.values():
            for preset_id in removed:
                t["mapping"].pop(preset_id, None)
        self.data["presets"] = new_presets
        self._changed()
        await self.apply(force=True, reason="presets changed")

    def _refuse_lost_temperature(self, preset: dict[str, Any]) -> None:
        """Refuses a preset that loses its temperature when heating or when cooling while a
        week uses the preset in that HVAC mode: the slot would have nothing to send. As for a
        preset removed while the weeks use it. A thermostat with a value of its own for the
        preset, in that HVAC mode, does not need the preset's temperature. A heat/cool slot
        uses both temperatures: there, only a temperature of its own replaces the preset's."""
        old = self.presets_by_id.get(preset["id"])
        if old is None:
            return
        own = {"heat": engine.SETPOINT_KEYS, "cool": ("preset_mode", "cool_temperature")}
        for mode, key in (("heat", "temperature"), ("cool", "cool_temperature")):
            if old.get(key) is None or preset.get(key) is not None:
                continue
            for entity_id, by_schedule in self.weeks.items():
                cell = self.mappings.get(entity_id, {}).get(preset["id"]) or {}
                current = self.current(self.hass.states.get(entity_id))
                modes = {engine.slot_hvac_mode(engine.slot_of(slot).settings, current) or "heat"
                         for week in by_schedule.values() for day in week for slot in day if slot[1] == preset["id"]}
                # A heat/cool slot sends two numbers: a device preset set by hand gives none
                if (mode in modes and not any(k in cell for k in own[mode])) or (engine.HEAT_COOL in modes and key not in cell):
                    raise model.InvalidData(
                        f"{preset['id']} is used in the weeks when {'heating' if mode == 'heat' else 'cooling'}: "
                        "it needs a temperature there")

    async def set_mapping(self, entity_id: str, mapping: Any) -> None:
        """Mapping set by hand for one thermostat ({} = defaults only)."""
        normalized = model.normalize_mapping(mapping, self.preset_ids)
        if normalized or entity_id in self.scheduled:
            self._thermostat(entity_id)["mapping"] = normalized
        else:
            self.thermostats.pop(entity_id, None)  # not scheduled: nothing left to keep
        self._changed()
        await self.apply(force=True, reason=f"mapping of {entity_id} changed")

    async def set_schedules(self, items: Any, revision: int | None = None) -> list[dict[str, str]]:
        """Create (empty or a copy), rename, move and delete schedules (see model.plan_schedules).
        An empty schedule puts every scheduled thermostat in eco (or the first preset) all week:
        each keeps a week in every schedule. The active schedule and its weeks do not change: the
        thermostats are not touched."""
        if revision is not None and revision != self.data["revision"]:
            raise StaleRevision
        schedules, created = model.plan_schedules(items, self.data["schedules"], self.data["active_schedule"])
        kept = {s["id"] for s in schedules}
        in_rules = ({rule["schedule"] for rule in self.data["rules"]} | {self.data["default_schedule"]}) - {None}
        if in_rules - kept:
            raise model.InvalidData(f"used by the activation rules: {sorted(in_rules - kept)}")
        preset_ids = list(self.presets_by_id)
        self._drop_layer_weeks({layer["id"] for s in self.data["schedules"] if s["id"] not in kept for layer in s["layers"]})
        for weeks in self.weeks.values():
            for schedule_id in set(weeks) - kept:
                del weeks[schedule_id]
            for schedule_id, source in created.items():
                weeks[schedule_id] = copy.deepcopy(weeks[source]) if source in weeks else model.empty_week(preset_ids)
        # Renamed or moved: no week changes. Created or deleted: every thermostat's weeks do (a
        # schedule deleted then created again may take the same id)
        if created or self.schedule_ids - kept:
            self._weeks_changed(self.scheduled)
        self.data["schedules"] = schedules
        self.data["revision"] += 1
        self._changed()
        return copy.deepcopy(schedules)

    async def activate_schedule(self, schedule_id: str, *, source: str, context: Context | None = None) -> None:
        """`source` (card, entity, service, rules) is told in the chauffage_schedule_activated event,
        fired on the select with the `context` of what activated it (the logbook says who)."""
        if schedule_id not in self.schedule_ids:
            raise model.InvalidData(f"unknown schedule: {schedule_id}")
        if schedule_id == self.data["active_schedule"]:
            return
        previous, self.data["active_schedule"] = self.data["active_schedule"], schedule_id
        self._track_layers()
        self.layers_applying = self._layers_that_apply()
        self._changed()
        self.hass.bus.async_fire(EVENT_SCHEDULE_ACTIVATED, {
            "schedule": schedule_id, "schedule_name": self.schedule_name(schedule_id),
            "previous_schedule": previous, "source": source, "entity_id": self.schedule_select(),
        }, context=context)
        _LOGGER.info("Schedule %s activated (%s), was %s", schedule_id, source, previous)
        await self.apply(force=True, reason=f"schedule {schedule_id} activated ({source})")

    # ----- layers -----

    @property
    def layer_ids(self) -> set[str]:
        """The ids of every schedule's layers."""
        return {layer["id"] for schedule in self.data["schedules"] for layer in schedule["layers"]}

    def _schedule(self, schedule_id: str) -> dict[str, Any]:
        schedule = next((s for s in self.data["schedules"] if s["id"] == schedule_id), None)
        if schedule is None:
            raise model.InvalidData(f"unknown schedule: {schedule_id}")
        return schedule

    async def set_layers(self, schedule_id: str, layers: Any) -> list[dict[str, Any]]:
        """A schedule's layers, top first (see model.normalize_layers). A layer removed loses its
        weeks. The thermostats follow the layers of the active schedule at once."""
        schedule = self._schedule(schedule_id)
        current = {layer["id"] for layer in schedule["layers"]}
        normalized = model.normalize_layers(layers, current, self.layer_ids)
        for layer in normalized:
            if layer["condition"] is not None:
                try:
                    Template(layer["condition"], self.hass).ensure_valid()
                except TemplateError as err:
                    raise model.InvalidData(f"{layer['name']}: invalid template: {err}") from err
        self._drop_layer_weeks(current - {layer["id"] for layer in normalized})
        schedule["layers"] = normalized
        self.data["revision"] += 1
        self._changed()
        if schedule_id == self.data["active_schedule"]:
            self._track_layers()
            await self.follow_layers(force=True)
        return copy.deepcopy(normalized)

    def _drop_layer_weeks(self, layer_ids: set[str]) -> None:
        changed = [entity_id for entity_id, t in self.thermostats.items() if layer_ids & set(t["layer_weeks"])]
        for entity_id in changed:
            weeks = self.thermostats[entity_id]["layer_weeks"]
            self.thermostats[entity_id]["layer_weeks"] = {k: v for k, v in weeks.items() if k not in layer_ids}
        self._weeks_changed(changed)

    def _layer_applies(self, layer: dict[str, Any]) -> bool:
        """Enabled, and its condition true (no condition: always). A condition that fails does
        not apply."""
        if not layer["enabled"]:
            return False
        if layer["condition"] is None:
            return True
        try:
            return result_as_boolean(Template(layer["condition"], self.hass).async_render(parse_result=False))
        except TemplateError as err:
            _LOGGER.warning("Layer %s: %s", layer["name"], err)
            return False

    def _layers_that_apply(self) -> tuple[str, ...]:
        layers = self._schedule(self.data["active_schedule"])["layers"]
        return tuple(layer["id"] for layer in layers if self._layer_applies(layer))

    @callback
    def _track_layers(self) -> None:
        """Watches the entities (and the time) the conditions of the active schedule's layers
        depend on."""
        if self._unsub_layers:
            self._unsub_layers()

        @callback
        def changed() -> None:
            self.entry.async_create_task(self.hass, self.follow_layers(), "chauffage layers")

        layers = self._schedule(self.data["active_schedule"])["layers"]
        self._unsub_layers = self.track_templates(
            [layer["condition"] for layer in layers if layer["enabled"] and layer["condition"]], changed)

    async def follow_layers(self, force: bool = False) -> None:
        """The thermostats follow the layers that apply now, when they changed (or `force`)."""
        applying = self._layers_that_apply()
        if applying == self.layers_applying and not force:
            return
        before, self.layers_applying = self.layers_applying, applying
        self._notify(DATA)
        names = {layer["id"]: layer["name"] for layer in self._schedule(self.data["active_schedule"])["layers"]}
        schedule, select = self.data["active_schedule"], self.schedule_select()
        for event, layer_ids in ((EVENT_LAYER_ENDED, set(before) - set(applying)), (EVENT_LAYER_STARTED, set(applying) - set(before))):
            for layer_id in sorted(layer_ids):
                _LOGGER.info("Layer %s %s", names.get(layer_id, layer_id), "started" if event == EVENT_LAYER_STARTED else "ended")
                self.hass.bus.async_fire(event, {"layer": layer_id, "layer_name": names.get(layer_id, layer_id),
                                                 "schedule": schedule, "entity_id": select})
        what = ", ".join(names[layer_id] for layer_id in applying) or "none"
        await self.apply(force=True, reason=f"layers applying: {what}")

    # ----- activation rules -----

    async def set_rules(self, rules: Any, default_schedule: Any) -> None:
        """New activation rules. They activate their schedule when what they give changes, as
        when their entities change: a schedule chosen by hand stays if the outcome is the same."""
        normalized = model.normalize_rules(rules, default_schedule, self.schedule_ids)
        for rule in normalized:
            try:
                Template(rule["template"], self.hass).ensure_valid()
            except TemplateError as err:
                raise model.InvalidData(f"invalid template: {err}") from err
        self.data["rules"], self.data["default_schedule"] = normalized, default_schedule
        self._changed()
        self._track_rules()
        await self.follow_rules()

    @callback
    def _track_rules(self) -> None:
        """Watches the entities (and the time) the templates of the rules depend on."""
        if self._unsub_rules:
            self._unsub_rules()
        self.rule_results = []

        @callback
        def changed() -> None:
            self.entry.async_create_task(self.hass, self.follow_rules(), "chauffage rules")

        self._unsub_rules = self.track_templates([rule["template"] for rule in self.data["rules"]], changed)

    @callback
    def track_templates(self, templates: list[str], action: Callable[[], None]) -> Callable[[], None] | None:
        """Calls `action` (a callback) when the result of one of these templates may have changed:
        HA's template tracking (the entities they read, the time when they use now()). Empty and
        invalid templates are left out; None when nothing is tracked."""
        tracked = []
        for text in templates:
            template = Template(text, self.hass)
            try:
                template.ensure_valid()
            except TemplateError:
                continue
            if text.strip():
                tracked.append(TrackTemplate(template, None))
        if not tracked:
            return None

        @callback
        def changed(_event: Event | None, _updates: list) -> None:
            action()

        return async_track_template_result(self.hass, tracked, changed).async_remove

    def render_rule(self, rule: dict[str, Any]) -> tuple[Any, str | None, str | None]:
        """(result, text, error) of a rule now. The result: True / False for a rule with a schedule,
        the schedule its template gives (False: none) for a rule without; None when its template is
        empty or fails (the rule does not apply)."""
        if not rule["template"].strip():
            return None, None, None
        try:
            text = Template(rule["template"], self.hass).async_render(parse_result=False)
        except TemplateError as err:
            return None, None, str(err)
        if rule["schedule"]:
            return result_as_boolean(text), text, None
        return model.schedule_named(text, self.data["schedules"]) or False, text, None

    def _evaluate_rules(self) -> list[Any]:
        results = []
        for rule in self.data["rules"]:
            result, _, error = self.render_rule(rule)
            if error:
                _LOGGER.warning("Activation rule %s: %s", rule["template"], error)
            results.append(result)
        return results

    async def follow_rules(self, force: bool = False) -> None:
        """Activates the schedule the rules give when their outcome changed (or `force`)."""
        results = self._evaluate_rules()
        notify = results != self.rule_results
        self.rule_results = results
        outcome = model.rules_outcome(self.data["rules"], results, self.data["default_schedule"])
        changed = outcome != self.data["rules_choice"]
        if changed:
            self.data["rules_choice"] = outcome
            self._changed()
        elif notify:
            self._notify(DATA)
        if outcome is not None and (changed or force):
            await self.activate_schedule(outcome, source="rules")

    async def set_override(self, entity_id: str, override: dict[str, Any] | None, *, source: str,
                           resend: bool = False, context: Context | None = None) -> None:
        """Create / change / extend (override) or remove (None) a thermostat's override, from the
        card or the service (`source`, told in the events with the `context` of the change;
        "thermostat" for a change on it back to the schedule).

        A temperature is fitted to the thermostat (limits, step). A new override or a new value
        is sent to the thermostat unless it already has it; a new end alone is not, unless
        `resend` (the service: an automation setting it again puts back a thermostat that lost
        it). ThermostatFailed, and nothing recorded, if the thermostat could not be reached; none
        on a paused thermostat."""
        if entity_id not in self.scheduled:
            raise model.InvalidData(f"not scheduled: {entity_id}")
        if override is not None and self.is_paused(entity_id):
            raise ThermostatPaused(f"paused: {entity_id}")
        if override is None:
            if not self._drop_override(entity_id, source, context):
                return
            self._changed()
            await self.apply(resumed=entity_id, reason=f"override ended ({source})")
            return
        override = model.normalize_override(override)
        if "hvac_mode" in override["target"] and not self.controls_hvac_mode(entity_id):
            raise model.InvalidData(f"{entity_id}: Chauffage does not control its HVAC mode")
        current = self.current(self.hass.states.get(entity_id))
        target = override["target"] = engine.fit(override["target"], current)
        before = self.data["overrides"].get(entity_id)
        # Why a change by hand ends then: kept with its end, dropped once the end is chosen here
        # Compared as instants: the card sends the same end in UTC. A new start makes a new
        # override: a duration counted from the former start would be wrong.
        same_end = before is not None and all(
            engine.parse_datetime(before.get(key)) == engine.parse_datetime(override.get(key)) for key in ("start", "end"))
        if override.get("ends_at") == NEXT_SLOT and self.is_next_slot(entity_id, override["end"], current):
            pass  # "Until the next slot" on the card: checked here, not taken on trust
        elif same_end and "ends_at" in before:
            override["ends_at"] = before["ends_at"]
        else:
            override.pop("ends_at", None)
        new_value = before is None or before["target"] != target
        left_alone = current is not None and engine.ignored(current)  # sent when it is back
        to_send = None
        if (new_value or resend) and not left_alone:
            to_send = self.needs(entity_id, target, current, by_user=not override.get("preset"))
        if to_send is not None and not await self.send(entity_id, to_send, f"override set by {source}"):
            raise ThermostatFailed(entity_id)
        self._keep_override(entity_id, override, source, context)
        self._changed()

    def refuse_lone_temperature(self, entity_id: str, override: Any) -> None:
        """Refuses a new override to a single temperature in heat/cool, on a thermostat that
        takes a range there, as chauffage.set_override does: the thermostat would refuse the
        temperature, and the override would do nothing. An override that already has this value
        keeps it: its end may still change."""
        target = override.get("target") if isinstance(override, dict) else None
        if (not isinstance(target, dict) or "temperature" not in target or override.get("preset")
                or any(key in target for key in engine.RANGE_KEYS)):
            return
        before = self.data["overrides"].get(entity_id)
        current = self.current(self.hass.states.get(entity_id))
        if current is None or not current.supports_range or (before and before["target"] == engine.fit(target, current)):
            return
        if (target.get("hvac_mode") or current.state) == engine.HEAT_COOL:
            raise model.InvalidData(f"{entity_id} takes a range of temperatures in heat_cool, not a single temperature")

    def next_slot_end(self, entity_id: str, current: engine.Thermostat | None, plan: engine.Plan | None = None,
                      now: datetime | None = None) -> datetime | None:
        """The start of the next slot that changes the thermostat's target, as for a change by
        hand made now: at least MIN_MANUAL_OVERRIDE minutes away, within a week. None without one."""
        now, plan = now or dt_util.now(), plan or self.plan()
        not_before = dt_util.as_local(dt_util.as_utc(now) + timedelta(minutes=MIN_MANUAL_OVERRIDE))
        until = dt_util.as_local(dt_util.as_utc(now) + timedelta(minutes=MAX_MANUAL_OVERRIDE))
        return plan.next_change(entity_id, now, current, not_before=not_before, until=until)

    def is_next_slot(self, entity_id: str, end: str, current: engine.Thermostat | None) -> bool:
        """Whether `end` is the next slot a change made now would end at (next_slot_end)."""
        slot = self.next_slot_end(entity_id, current)
        return slot is not None and slot == engine.parse_datetime(end)

    @callback
    def record_override(self, entity_id: str, override: dict[str, Any], context: Context | None = None) -> None:
        """The override of a change by hand, only recorded: the thermostat set it itself, and
        sending it back could undo a second change made meanwhile."""
        self._keep_override(entity_id, model.normalize_override(override), "thermostat", context)
        self._changed()

    def override_info(self, entity_id: str) -> dict[str, Any]:
        """A thermostat's override as automations see it (sensor, event): its target, the preset
        it was set to, its end in local time (None without override). Also its kind and value, as
        before #91: "preset" and the climate preset, or "temperature" and the temperature."""
        override = self.data["overrides"].get(entity_id) or {}
        end = engine.parse_datetime(override.get("end"))
        return {"target": override.get("target"), "preset": override.get("preset"), **_kind_and_value(override.get("target")),
                "end": dt_util.as_local(end).isoformat() if end else None}

    @callback
    def _keep_override(self, entity_id: str, override: dict[str, Any], source: str,
                       context: Context | None = None) -> None:
        """Records an override, and tells it: a new one or a new value as an override started,
        a new end alone as an end changed."""
        before = self.data["overrides"].get(entity_id)
        self.data["overrides"][entity_id] = override
        info = self.override_info(entity_id)
        if before is None or any(before.get(key) != override.get(key) for key in ("target", "preset")):
            _LOGGER.info("%s: override started by %s: %s until %s", entity_id, source, _describe(override), info["end"])
            self.hass.bus.async_fire(EVENT_OVERRIDE_STARTED, {"entity_id": entity_id, **info, "source": source,
                                                              **_end_data(override)}, context=context)
        elif engine.parse_datetime(before.get("end")) != engine.parse_datetime(override.get("end")):
            _LOGGER.info("%s: override until %s, set by %s", entity_id, info["end"], source)
            self.hass.bus.async_fire(EVENT_OVERRIDE_END_CHANGED, {"entity_id": entity_id, **info, "source": source,
                                                                  **_end_data(override)}, context=context)

    @callback
    def _drop_override(self, entity_id: str, reason: str, context: Context | None = None) -> bool:
        """Removes a thermostat's override, and tells why; False if it had none."""
        override = self.data["overrides"].pop(entity_id, None)
        if override is None:
            return False
        _LOGGER.info("%s: override ended (%s): %s", entity_id, reason, _describe(override))
        self.hass.bus.async_fire(EVENT_OVERRIDE_ENDED, {"entity_id": entity_id, "reason": reason, **_end_data(override)},
                                 context=context)
        return True

    def new_override(self, target: engine.Target, minutes: int | None = None, end: datetime | None = None) -> dict[str, Any]:
        start = dt_util.now().replace(microsecond=0)
        # On the instant: wall-clock arithmetic is wrong in the hour repeated when summer time ends
        end = end or dt_util.as_local(dt_util.as_utc(start) + timedelta(minutes=minutes or self.override_duration))
        return {"target": dict(target), "start": start.isoformat(), "end": end.replace(microsecond=0).isoformat()}

    def manual_override(self, entity_id: str, target: engine.Target, current: engine.Thermostat | None) -> dict[str, Any]:
        """The override of a change by hand (#83), by the setting *End of a change by hand*, or
        *Turned off* for a thermostat turned off (#91): after the override duration
        (DURATION), at the next slot that changes the thermostat's target in the active schedule
        but at the latest after the duration (NEXT_SLOT_WITHIN_DURATION), or at that slot
        however far (NEXT_SLOT: a week later without one). A slot starting less than
        MIN_MANUAL_OVERRIDE minutes after the change does not count. Computed once, now: a
        schedule activated or a setting changed later does not move the end."""
        off = target.get("hvac_mode") == engine.OFF
        setting = self.off_override_end if off else self.manual_override_end_of(entity_id)
        unbounded = setting == NEXT_SLOT
        override = self.new_override(target, MAX_MANUAL_OVERRIDE if unbounded else None)
        if setting == DURATION:
            return override | {"ends_at": DURATION}
        # In the local time zone (not a fixed offset): the slots follow its DST changes
        start, end = (dt_util.as_local(engine.parse_datetime(override[key])) for key in ("start", "end"))
        # On the instant: wall-clock arithmetic is wrong in the hour repeated when summer time ends
        not_before = dt_util.as_local(dt_util.as_utc(start) + timedelta(minutes=MIN_MANUAL_OVERRIDE))
        slot = self.plan().next_change(entity_id, start, current, not_before=not_before, until=end)
        if slot is not None:
            return override | {"end": slot.isoformat(), "ends_at": NEXT_SLOT}
        return override | {"ends_at": NO_NEXT_SLOT if unbounded else DURATION}

    async def reproduce(self, entity_id: str, hvac_mode: str | None, attributes: dict[str, Any]) -> bool:
        """Sets a thermostat to an HVAC mode (None: keeps its own) and attributes, as a scene
        does (Home Assistant's reproduce_state: the HVAC mode, the setpoint, then the preset, the
        swing and the fan), with the integration's own context; False if a call failed."""
        context = Context()
        self._own_contexts.append(context.id)
        # Not in HVAC_MODES, so reproduce_state sends no HVAC mode: the thermostat keeps its own
        state = State(entity_id, hvac_mode or "", attributes)
        try:
            await async_reproduce_state(self.hass, [state], context=context)
        except Exception as err:  # noqa: BLE001 — one unreachable valve must not stop the others
            _LOGGER.warning("%s: %s failed: %s", entity_id, _describe({**attributes, **({"hvac_mode": hvac_mode} if hvac_mode else {})}), err)
            return False
        return True

    # ----- commands applied late (docs/decisions.md, "Commands applied late") -----

    async def send(self, entity_id: str, target: engine.Target, why: str) -> bool:
        """Sets a thermostat to a target, as a scene does (#91): Home Assistant's reproduce_state
        sends the HVAC mode when it changes, the setpoint, then the preset, the vanes and the fan.
        A thermostat that shows the whole target (a VTherm: as it was asked) gets nothing;
        otherwise it gets the whole target (#112). Before a setpoint, a thermostat that
        lists the preset "none" leaves the preset it shows (engine.preset_to_leave), even when it
        already shows the setpoint. A thermostat that refuses to leave its preset gets the
        setpoint anyway (docs/decisions.md, "Scheduling"). Logged with
        `why`; False if a call failed. The command is pending until the thermostat takes it: a battery valve may apply
        it hours later, even after a failed call (the Zigbee message waits for it). A target the
        thermostat already shows in full sends nothing, and nothing is pending: a change by hand
        to that value later must not pass for a command applied late."""
        self._remember_settings(entity_id, target)
        commands = self.data["pending"].get(entity_id, [])
        # Not what the thermostat already shows, unless it may still apply an older command:
        # then everything, or what it shows now could be undone later
        state = self.hass.states.get(entity_id)
        actual = self.current(state)
        current = None if commands else actual
        shown = current is not None and engine.satisfied(target, current)
        # A thermostat that keeps its preset when it gets a setpoint leaves the preset first
        leave = engine.preset_to_leave(target, actual)
        if shown and leave is None:
            _LOGGER.debug("%s: %s already shown, nothing sent (%s)", entity_id, _describe(target), why)
            return True
        # Otherwise the whole target, as a scene: a setpoint read in another HVAC mode, or on a
        # preset, says nothing of the one the thermostat will have (#112). The HVAC mode only
        # when it changes
        hvac_mode = target.get("hvac_mode")
        if current is not None and hvac_mode in (current.state, current.shown):
            hvac_mode = None
        attributes = {key: value for key, value in target.items() if key != "hvac_mode"}
        waiting = "".join(f"; not applied yet: {_describe(c)} sent at {_time(c['sent'])}" for c in commands)
        _LOGGER.info("%s: %s sent (%s)%s", entity_id, _describe(target), why, waiting)
        # Only the preset to leave: the thermostat shows the rest, so nothing will be pending
        if not shown:
            if commands and commands[-1]["target"] == target:
                commands.pop()  # sent again: waited for from now
            commands.append({"target": dict(target), "sent": dt_util.now().isoformat()})
            self.data["pending"][entity_id] = commands
            self._save()
        if leave is not None:
            kept = engine.preset_value(state.attributes.get("preset_mode"))
            if await self.reproduce(entity_id, hvac_mode, {"preset_mode": leave}):
                hvac_mode = None
            else:
                _LOGGER.warning("%s: could not leave its preset %s, the setpoint is sent anyway", entity_id, kept)
        return await self.reproduce(entity_id, hvac_mode, attributes)

    def pending(self, entity_id: str) -> list[engine.Target]:
        """The commands sent to a thermostat that it does not show yet, oldest first."""
        return [c["target"] for c in self.data["pending"].get(entity_id, [])]

    def needs(self, entity_id: str, target: engine.Target, current: engine.Thermostat | None,
              by_user: bool = False) -> engine.Target | None:
        """The target to send (_to_send) when the thermostat needs it: the thermostat does not
        show it, or would apply another command later. None when there is nothing to send.
        `by_user`: an override without a Chauffage preset (in cool, a temperature the user typed
        is sent, a preset's heating temperature is not)."""
        sent = self._to_send(entity_id, target, current, by_user)
        if current is None:
            return sent
        # A device preset left on at the target's temperature would still fight the setpoint
        if not engine.satisfied(sent, current) or engine.preset_to_leave(sent, current) is not None:
            return sent
        commands = self.pending(entity_id)
        return sent if commands and commands[-1] != sent else None

    @callback
    def _applied(self, entity_id: str, before: engine.Thermostat | None,
                 after: engine.Thermostat | None) -> dict[str, Any] | None:
        """The command not applied yet that the thermostat has just taken (None: none): that one
        and the older ones are done."""
        commands = self.pending(entity_id)
        index = engine.applied_command(commands, before, after) if after and commands else None
        if index is None:
            return None
        command = self.data["pending"][entity_id][index]
        self._drop_pending(entity_id, index + 1)
        return command

    @callback
    def _drop_pending(self, entity_id: str, count: int | None = None) -> None:
        """Forgets a thermostat's oldest commands not applied yet (all of them by default)."""
        commands = self.data["pending"].get(entity_id)
        if not commands:
            return
        del commands[:count]
        if not commands:
            del self.data["pending"][entity_id]
        self._save()

    async def _realign(self, entity_id: str, reason: str = "command applied late") -> None:
        """A command applied late, after the thermostat was meant to do something else, or a
        thermostat turned back on: set to its override, or to its slot."""
        override = self.data["overrides"].get(entity_id)
        if override is None:
            await self.apply(include={entity_id}, reason=reason)
            return
        async with self._lock:
            current = self.current(self.hass.states.get(entity_id))
            if current is None or engine.ignored(current):
                return
            to_send = self.needs(entity_id, override["target"], current, by_user=not override.get("preset"))
            if to_send is not None:
                await self.send(entity_id, to_send, f"{reason}, back to the override")

    # ----- scheduling -----

    async def apply(self, *, force: bool = False, resumed: str | None = None, ended: list[str] | None = None,
                    since: datetime | None = None, include: set[str] | None = None, reason: str | None = None) -> None:
        """Sends the thermostats their slot (see engine.targets); `reason`, logged with each
        command, says why (by default: a new slot)."""
        async with self._lock:
            now, retry = dt_util.now(), set(self._retry)
            plan = self.plan()
            todo = engine.targets(
                plan,
                now,
                {e: t for e in self.active if (t := self.current(self.hass.states.get(e)))},
                force=force,
                resumed=resumed,
                ended=ended or (),
                since=since,
                include=frozenset(include or ()) | frozenset(self._retry),
                pending={e: commands[-1] for e in self.data["pending"] if (commands := self.pending(e))},
            )
            # A thermostat to retry that needs nothing anymore (already right, override, off…)
            self._retry &= {entity_id for entity_id, _ in todo}
            for i, (entity_id, target) in enumerate(todo):
                if i and self.pause:
                    await asyncio.sleep(self.pause)
                if entity_id not in self.thermostats or self.is_paused(entity_id):
                    continue  # paused or forgotten meanwhile
                why = ("retry after a failed command" if entity_id in retry
                       else "override ended (expired)" if entity_id in (ended or ())
                       else reason or "new slot")
                slot, _ = plan.slot_at(entity_id, now)
                what = slot.preset or slot.settings.get("hvac_mode")  # an off or a fan-only slot has no preset
                done = await self.send(entity_id, target, f"{why}, {what} of schedule {self.data['active_schedule']}")
                # Not delivered (unreachable valve…): sent again at the next minutes
                if done:
                    self._retry.discard(entity_id)
                else:
                    self._retry.add(entity_id)

    async def _tick(self, now: datetime) -> None:
        ended = engine.ended_overrides(self.data["overrides"], dt_util.now())
        since, self._last_tick = self._last_tick, dt_util.now()
        # Dropped before the slots are applied (which takes a while): one set again meanwhile is a
        # new override, sent to the thermostat
        for entity_id in ended:
            self._drop_override(entity_id, "expired")
        if ended:
            self._changed()
        for entity_id, commands in list(self.data["pending"].items()):
            if expired := engine.expired_commands([c["sent"] for c in commands], dt_util.now()):
                self._drop_pending(entity_id, expired)
        await self.apply(ended=ended, since=since)
        self._notify(TICK)

    # ----- manual changes -----

    @callback
    def _track_thermostats(self) -> None:
        if self._unsub_states:
            self._unsub_states()
        entities = list(self.scheduled)
        self._unsub_states = (
            async_track_state_change_event(self.hass, entities, self._state_changed) if entities else None
        )

    @callback
    def _learn(self, state: State | None) -> bool:
        """While a thermostat is on a preset, its setpoint is that preset's temperature: its
        cooling temperature while it cools, kept apart. In heat/cool, in dry and in fan only, the
        setpoint shown is not a preset's temperature: nothing is learned."""
        current = self.current(state)
        if current is None or engine.ignored(current) or state.entity_id not in self.thermostats:
            return False
        data = self.thermostats[state.entity_id]
        learned = False
        temperatures = (data.setdefault("cool_preset_temperatures", {}) if current.state == "cool"
                        else data["preset_temperatures"])
        # A VTherm on another preset than asked, for example its central mode in frost
        # protection: its setpoint is not the asked preset's temperature (#92). Nor is the frost
        # setpoint it shows on the asked preset while its window is open
        if (current.temperature is not None and not engine.is_manual_preset(current.preset)
                and _cause(state) is None
                and current.state not in (engine.HEAT_COOL, engine.DRY, engine.FAN_ONLY)
                and current.preset == engine.preset_value(state.attributes.get("preset_mode"))
                and temperatures.get(current.preset) != current.temperature):
            temperatures[current.preset] = current.temperature
            learned = True
        if learned:
            self._changed()
        return learned

    @callback
    def _state_changed(self, event: Event[EventStateChangedData]) -> None:
        old, new = event.data["old_state"], event.data["new_state"]
        if not self._learn(new) and (self.temperatures_of(old) != self.temperatures_of(new)
                                     or self.temperatures_of(old, cool=True) != self.temperatures_of(new, cool=True)
                                     or _cause(old) != _cause(new)):
            self._notify()  # published by the thermostat: the card shows them
        # Paused thermostats are followed for their preset temperatures only
        if old is None or new is None or self.is_paused(new.entity_id):
            return
        before, after = self.current(old), self.current(new)
        self._forget_settings(new.entity_id, before, after, given_back=new.context.id in self._own_contexts)
        applied = self._applied(new.entity_id, before, after)
        if engine.ignored(before) and not engine.ignored(after):
            # Turned back on, back online, or ready after a restart: the thermostat may have
            # missed slot changes, and never got the override set while it was away
            back = engine.ignored(dataclasses.replace(before, ready=True))
            why = f"back from {old.state}" if back else "thermostat ready"
            catch_up = self._realign(new.entity_id, why)
            self.entry.async_create_task(self.hass, catch_up, "chauffage catch up")
            return
        context = new.context
        # Changes made by the schedule, or by any automation / script, are not overrides
        if context.id in self._own_contexts or context.parent_id is not None:
            return
        # On the device, a command sent earlier and applied late: not a change by hand (in doubt,
        # no override). Set back once the thermostat has no newer command to apply.
        if applied and context.user_id is None:
            if self.data["pending"].get(new.entity_id):
                then = "a newer command is not applied yet"
            else:
                then = "set back to its " + ("override" if new.entity_id in self.data["overrides"] else "slot")
                self.entry.async_create_task(self.hass, self._realign(new.entity_id), "chauffage realign late")
            _LOGGER.info("%s: applied late a command sent at %s (%s): not an override, %s",
                         new.entity_id, _time(applied["sent"]), _describe(applied), then)
            return
        plan = self.plan()
        slot, _ = plan.slot_at(new.entity_id, dt_util.now())
        expected = plan.target_of(new.entity_id, slot, after)
        if expected is not None:  # what the slot sends this thermostat now
            expected = engine.complete(expected, after)
        preset_temperature = self.preset_temperature(new, expected["preset_mode"], after.state == "cool") \
            if expected is not None and "preset_mode" in expected else None
        current = self.data["overrides"].get(new.entity_id)
        change = engine.manual_change(
            before, after, by_user=context.user_id is not None, expected=expected,
            preset_temperature=preset_temperature,
            override=current["target"] if current else None,
        )
        if change is None:
            return
        _LOGGER.info("%s: changed %s (%s); the slot asks for %s: %s", new.entity_id,
                     "by a user" if context.user_id else "on the device", _change(before, after),
                     _describe(expected) if expected else "nothing",
                     "back to its slot" if change == engine.RESUME else "an override")
        if change == engine.RESUME:
            if new.entity_id in self.data["overrides"]:
                resume = self.set_override(new.entity_id, None, source="thermostat", context=context)
            else:  # turned back on without an override: it may have missed slots while off
                resume = self.apply(include={new.entity_id}, reason=f"back from {old.state}")
            self.entry.async_create_task(self.hass, resume, "chauffage resume")
            return
        recorded = self.manual_override(new.entity_id, change, after)
        if current and current.get("preset") and all(
                change.get(key) == current["target"].get(key) for key in engine.SETPOINT_TARGET_KEYS):
            recorded["preset"] = current["preset"]  # its setpoint is still the preset's
        self.record_override(new.entity_id, recorded, context)

