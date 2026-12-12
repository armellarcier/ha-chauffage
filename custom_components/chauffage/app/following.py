"""Whether each scheduled thermostat follows its schedule (#118): the value the card shows and the
*Not following its schedule* binary sensor reads. Chauffage sends nothing because of it.

A new warning appears only once Chauffage has sent what it had to: the check waits for the
scheduler's lock, behind the commands on their way (the slots of the minute, a schedule
activated, an override set). A change of the data (a schedule activated, an override removed) only updates or ends a warning:
its commands are not sent yet (docs/decisions.md, "A thermostat that doesn't follow its
schedule").
"""

from __future__ import annotations

from collections.abc import Iterable
from datetime import datetime
from typing import TYPE_CHECKING, Any

from homeassistant.core import State, callback
from homeassistant.util import dt as dt_util

from ..const import DATA
from ..domain.following import does_not_follow, not_ready_cause
from ..domain.plan import Plan
from ..domain.target import RANGE_KEYS, Target
from ..domain.thermostat import Thermostat, preset_value, temperature_value
from ..thermostats.reader import cause, until

if TYPE_CHECKING:
    from .runtime import ChauffageRuntime


def shown(state: State) -> dict[str, Any]:
    """What a thermostat does, as it shows it: its HVAC mode, its preset, its setpoint, and its
    range in heat/cool. Not as it was asked: a VTherm off for its open window is off."""
    attributes = state.attributes
    out = {"hvac_mode": state.state, "preset_mode": preset_value(attributes.get("preset_mode")),
           "temperature": temperature_value(attributes.get("temperature"))}
    out |= {key: value for key in RANGE_KEYS if (value := temperature_value(attributes.get(key))) is not None}
    return out


class Following:
    def __init__(self, runtime: ChauffageRuntime) -> None:
        self._runtime = runtime
        # {thermostat: what it does instead of its schedule}, only for those that don't follow it
        self._values: dict[str, dict[str, Any]] = {}
        # No warning before Chauffage has set the thermostats at the start (start)
        self.started = False

    async def start(self) -> None:
        """Chauffage has set the thermostats to their slot and their override: from now on, a
        thermostat may be said to not follow its schedule."""
        self.started = True
        await self.check()

    async def check(self, entity_ids: Iterable[str] | None = None) -> None:
        """Computes again whether the thermostats follow their schedule, once the commands on
        their way are sent: a new warning may appear."""
        async with self._runtime.scheduler.lock:
            self.refresh(entity_ids, may_warn=True)

    def of(self, entity_id: str) -> dict[str, Any] | None:
        """None while the thermostat follows its schedule. Otherwise its Chauffage preset
        expected (`preset`, None for an off slot or an override at a temperature), the target
        expected as it is sent (`expected`), what the thermostat shows (`actual`), why when it
        says it (`cause`), until when when it says it (`until`, the end of a VTherm's timed preset),
        and since when (`since`, local time)."""
        return self._values.get(entity_id)

    @callback
    def data_changed(self, reason: str) -> None:
        """The data changed: a warning is updated or ended, never started (the commands are not
        sent yet)."""
        if reason == DATA:
            self.refresh()

    @callback
    def refresh(self, entity_ids: Iterable[str] | None = None, may_warn: bool = False) -> None:
        """Computes again whether the thermostats (all the controlled ones by default) follow their
        schedule; tells the listeners if anything changed. `may_warn`: a new warning may appear
        (check)."""
        runtime = self._runtime
        may_warn = may_warn and self.started
        active = set(runtime.installation.active)
        changed = False
        for entity_id in [e for e in self._values if e not in active]:
            del self._values[entity_id]
            changed = True
        now, plan = dt_util.now(), runtime.scheduler.plan()
        for entity_id in active if entity_ids is None else [e for e in entity_ids if e in active]:
            value, old = self._value(entity_id, plan, now), self._values.get(entity_id)
            if value is None or (old is None and not may_warn):
                if old is not None:
                    del self._values[entity_id]
                    changed = True
                continue
            value["since"] = old["since"] if old else now.isoformat()
            if value != old:
                self._values[entity_id] = value
                changed = True
        if changed:
            runtime.installation.notify(DATA)

    def _value(self, entity_id: str, plan: Plan, now: datetime) -> dict[str, Any] | None:
        runtime = self._runtime
        state = runtime.hass.states.get(entity_id)
        thermostat = runtime.gateway.read(state)
        expected, preset = self._expected(entity_id, plan, now, thermostat)
        why = cause(runtime.hass, state) or (not_ready_cause(thermostat, state.last_changed, now) if thermostat else None)
        if not does_not_follow(expected, thermostat, why, runtime.gateway.sent_at(entity_id), now,
                               state.state if state is not None else None):
            return None
        end = until(runtime.hass, state)  # a VTherm's timed preset (#101)
        return {"preset": preset, "expected": dict(expected), "actual": shown(state), "cause": why,
                "until": dt_util.as_local(end).isoformat() if end else None}

    def _expected(self, entity_id: str, plan: Plan, now: datetime, thermostat: Thermostat | None
                  ) -> tuple[Target | None, str | None]:
        """What Chauffage expects of a thermostat, as it is sent (its override, else its slot),
        and its Chauffage preset."""
        override = self._runtime.installation.overrides.get(entity_id)
        if override:
            target = self._runtime.scheduler.override_target(
                entity_id, override["target"], thermostat, by_user=not override.get("preset"), plan=plan)
            return target, override.get("preset")
        slot, _ = plan.slot_at(entity_id, now)
        target = plan.sent_target_of(entity_id, slot, thermostat)
        if target is None:
            return None, None
        return target.completed_for(thermostat), slot.preset
