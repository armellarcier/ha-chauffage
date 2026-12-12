"""A Versatile Thermostat: read as it was asked, not as it changed itself (#92)."""

from __future__ import annotations

from collections.abc import Mapping
from datetime import datetime
from typing import Any

from homeassistant.core import State

from ..domain.thermostat import is_manual_preset, preset_value, temperature_value
from ..domain.timeline import parse_datetime
from .generic import GenericReader

# VTherm's central mode in which it refuses every preset but frost (CENTRAL_MODE_FROST_PROTECTION)
CENTRAL_FROST_PROTECTION = "Frost protection"


class VThermReader(GenericReader):
    """Versatile Thermostat may change its HVAC mode, its preset and its setpoint by itself: it
    turns off for an open window or its auto start/stop, and sets the frost setpoint for a
    window. It keeps what it was asked for in requested_state. Off by its window or its auto
    start/stop, it is still "on" for Chauffage."""

    # VTherm goes to its manual preset by itself when it gets a setpoint
    leaves_preset_itself = True
    # VTherm keeps the setpoint asked while off, and starts again on it (#74)
    keeps_setpoint_while_off = True

    def asked(self, attributes: Mapping[str, Any]) -> tuple[str | None, str | None, float | None]:
        """VTherm's target_temperature in requested_state is the last manual setpoint, so it
        counts only on the manual preset, and only when it is known. The HVAC mode is None
        without requested_state: the state says it. The HVAC mode of requested_state counts only
        when the VTherm offers it: a VTherm may copy a mode of the device under it, for example
        a valve's own Auto mode shown as heat_cool (#177)."""
        hvac_mode, preset, temperature = super().asked(attributes)
        requested = attributes.get("requested_state")
        if isinstance(requested, Mapping) and requested.get("preset") is not None:
            preset = preset_value(requested["preset"])
            target = temperature_value(requested.get("target_temperature"))
            if is_manual_preset(preset) and target is not None:
                temperature = target
        if isinstance(requested, Mapping) and requested.get("hvac_mode") is not None:
            requested_mode = preset_value(requested["hvac_mode"])
            if requested_mode in [preset_value(mode) for mode in attributes.get("hvac_modes") or ()]:
                hvac_mode = requested_mode
        return hvac_mode, preset, temperature

    def ready(self, attributes: Mapping[str, Any]) -> bool:
        """VTherm 9 and later also say when they are not ready (is_ready). In central frost
        protection, a VTherm refuses every preset but frost, without an error (#103). During a
        timed preset, it keeps that preset whatever it is sent (#101)."""
        if in_central_frost(attributes) or in_timed_preset(attributes):
            return False
        return attributes.get("is_ready") is not False and super().ready(attributes)

    def cause(self, state: State) -> str | None:
        """As any thermostat, and "central_frost" while its central mode is in frost protection:
        Chauffage leaves it alone then, and the card says why (#118). During a timed preset,
        "timed_preset", unless an open window or the auto start/stop says more (#101)."""
        if in_central_frost(state.attributes):
            return "central_frost"
        return super().cause(state) or ("timed_preset" if in_timed_preset(state.attributes) else None)

    def until(self, state: State) -> datetime | None:
        """The end of its timed preset, while the timed preset is the cause (#101)."""
        if self.cause(state) != "timed_preset":
            return None
        return parse_datetime(state.attributes["timed_preset_manager"].get("end_time"))


def in_central_frost(attributes: Mapping[str, Any]) -> bool:
    """VTherm's central mode is in frost protection (#103)."""
    specific = attributes.get("specific_states")
    return isinstance(specific, Mapping) and specific.get("last_central_mode") == CENTRAL_FROST_PROTECTION


def in_timed_preset(attributes: Mapping[str, Any]) -> bool:
    """VTherm is in a timed preset: the VTherm card's boost, versatile_thermostat.set_timed_preset,
    or VTherm's manual override with a duration (timed_preset_manager, VTherm 8.4.2 and later).
    VTherm keeps it until its end, then puts back the preset it had before (#101)."""
    manager = attributes.get("timed_preset_manager")
    return isinstance(manager, Mapping) and bool(manager.get("is_active"))
