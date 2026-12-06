"""A Versatile Thermostat: read as it was asked, not as it changed itself (#92)."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from homeassistant.core import State

from ..domain.thermostat import is_manual_preset, preset_value, temperature_value
from ..domain.timeline import parse_datetime
from .generic import GenericReader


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
        """VTherm 9 and later also say when they are not ready (is_ready)."""
        return attributes.get("is_ready") is not False and super().ready(attributes)

    def timed_preset(self, state: State) -> dict[str, Any] | None:
        """VTherm's timed preset (versatile_thermostat.set_timed_preset) or its manual override
        with a duration, while it lasts: {"preset", "end"}. VTherm keeps it whatever preset it is
        asked meanwhile, and at its end puts back by itself the preset it had before it started,
        not the one asked meanwhile."""
        manager = state.attributes.get("timed_preset_manager")
        if not isinstance(manager, Mapping) or not manager.get("is_active"):
            return None
        return {"preset": preset_value(manager.get("preset")), "end": parse_datetime(manager.get("end_time"))}
