"""How Chauffage reads a thermostat from its state: a Versatile Thermostat as it was asked, any
other climate entity as it shows itself (thermostats/)."""

from homeassistant.core import State

from custom_components.chauffage.thermostats.generic import GenericReader
from custom_components.chauffage.thermostats.vtherm import VThermReader

GENERIC, VTHERM = GenericReader(), VThermReader()
MODES = {"hvac_modes": ["heat", "off"]}  # a VTherm always lists its HVAC modes


def cause(attributes: dict, state: str) -> str | None:
    return GENERIC.cause(State("climate.salon", state, attributes))


def test_a_thermostat_is_ready_once_it_shows_a_setpoint_or_a_preset():
    """At a restart, a thermostat may write a first state before it has restored its own: VTherm
    writes `off` without setpoint or preset (#93)."""
    assert not GENERIC.ready({})
    assert not GENERIC.ready({"temperature": None, "current_temperature": None})
    assert GENERIC.ready({"temperature": 20.0})
    assert GENERIC.ready({"preset_mode": "eco"})
    assert GENERIC.ready({"target_temp_low": 18.0, "target_temp_high": 24.0})  # heat_cool


def test_a_vtherm_is_not_ready_while_it_says_so():
    """VTherm 9 and later publish is_ready; VTherm 8 publishes nothing."""
    assert not VTHERM.ready({"temperature": 20.0, "is_ready": False})
    assert VTHERM.ready({"temperature": 20.0, "is_ready": True})
    assert VTHERM.ready({"temperature": 20.0})  # VTherm 8
    assert GENERIC.ready({"temperature": 20.0, "is_ready": False})  # not a VTherm's attribute


def test_a_vtherm_is_not_ready_in_central_frost_protection():
    """In central frost protection, VTherm refuses every preset but frost, without an error
    (#103). The other central modes take the commands."""
    def central(mode: str) -> dict:
        return {"preset_mode": "frost", "is_ready": True, "specific_states": {"last_central_mode": mode}}
    assert not VTHERM.ready(central("Frost protection"))
    for mode in ("Auto", "Stopped", "Heat only", "Cool only", None):
        assert VTHERM.ready(central(mode))
    assert GENERIC.ready(central("Frost protection"))  # not a VTherm's attribute
    # Why Chauffage leaves it alone, for the warning that it doesn't follow its schedule (#118)
    assert VTHERM.cause(State("climate.salon", "heat", central("Frost protection"))) == "central_frost"
    assert VTHERM.cause(State("climate.salon", "heat", central("Auto"))) is None


def test_a_vtherm_asked_for_no_setpoint_keeps_the_setpoint_it_shows():
    """A requested_state on the manual preset without a setpoint: the setpoint shown counts."""
    shown = MODES | {"preset_mode": "none", "temperature": 19.0,
                     "requested_state": {"hvac_mode": "heat", "target_temperature": None, "preset": "none"}}
    assert VTHERM.asked(shown) == ("heat", "none", 19.0)


def test_a_vtherm_is_read_as_it_was_asked_not_as_it_changed_itself():
    """VTherm keeps what it was asked for in requested_state (#92): an open window turns it off
    or sets the frost setpoint, and its intent stays heat."""
    window = MODES | {"preset_mode": "none", "temperature": 7.0,
                      "requested_state": {"hvac_mode": "heat", "target_temperature": 17.5, "preset": "none"}}
    assert VTHERM.asked(window) == ("heat", "none", 17.5)
    assert GENERIC.asked(window) == (None, "none", 7.0)  # not a VTherm's attribute


def test_a_vtherm_on_a_preset_keeps_the_setpoint_it_shows():
    """On a preset, requested_state keeps the last manual setpoint, not the preset's."""
    window = MODES | {"preset_mode": "eco", "temperature": 7.0,
                      "requested_state": {"hvac_mode": "heat", "target_temperature": 19.0, "preset": "eco"}}
    assert VTHERM.asked(window) == ("heat", "eco", 7.0)
    central = MODES | {"preset_mode": "frost", "temperature": 7.0,
                       "requested_state": {"hvac_mode": "heat", "target_temperature": 19.0, "preset": "comfort"}}
    assert VTHERM.asked(central) == ("heat", "comfort", 7.0)


def test_a_vtherm_without_requested_state_is_read_as_it_shows():
    """A state without requested_state: the attributes as they are."""
    assert VTHERM.asked({"preset_mode": "eco", "temperature": 17.0}) == (None, "eco", 17.0)
    assert VTHERM.asked({"preset_mode": "eco", "temperature": 17.0, "requested_state": {}}) == (None, "eco", 17.0)


def test_a_vtherm_goes_to_its_manual_preset_by_itself():
    """Versatile Thermostat leaves its preset when it gets a setpoint: Chauffage sets no preset
    "none" before the setpoint (Target.preset_to_leave)."""
    attributes = {"preset_mode": "eco", "preset_modes": ["none", "eco"], "temperature": 17.0}
    assert VTHERM.read(State("climate.salon", "heat", attributes)).leaves_preset_itself
    assert not GENERIC.read(State("climate.salon", "heat", attributes)).leaves_preset_itself


def test_why_a_vtherm_protects_itself():
    """For the card: VTherm says why it turned itself off (hvac_off_reason in its
    specific_states), and whether its window is open while it keeps heating at the frost setpoint (window_manager, C8)."""
    assert cause({"specific_states": {"hvac_off_reason": "hvac_off_window"}}, "off") == "window"
    assert cause({"specific_states": {"hvac_off_reason": "hvac_off_auto_start_stop"}}, "off") == "auto_start_stop"
    assert cause({"specific_states": {"hvac_off_reason": "hvac_off_manual"}}, "off") is None
    # The window action "frost": the VTherm stays on
    assert cause({"specific_states": {"window_manager": {"window_state": "on"}, "hvac_mode_reason": "hvac_off_window_detection"}}, "heat") == "window"
    assert cause({"specific_states": {"window_manager": {"window_state": "off"}, "hvac_mode_reason": "hvac_off_window_detection"}}, "heat") is None
    assert cause({"specific_states": {"hvac_off_reason": "hvac_off_auto_start_stop"}}, "heat") is None  # started again
    assert cause({"window_manager": {"window_state": "on"}}, "heat") == "window"  # VTherm 10.5
    assert cause({}, "heat") is None


def test_a_vtherm_is_read_in_the_hvac_mode_it_was_asked_only_if_it_offers_it():
    """A VTherm over a valve may copy the valve's own Auto mode, shown as heat_cool, into
    requested_state (#177). A mode the VTherm does not offer comes from the state instead."""
    valve = {"hvac_modes": ["heat", "sleep", "off"], "preset_mode": "eco", "temperature": 17.0,
             "requested_state": {"hvac_mode": "heat_cool", "target_temperature": None, "preset": "eco"}}
    assert VTHERM.asked(valve) == (None, "eco", 17.0)
    back_to_heat = valve | {"requested_state": {"hvac_mode": "heat", "target_temperature": None, "preset": "eco"}}
    assert VTHERM.asked(back_to_heat) == ("heat", "eco", 17.0)


def test_a_vtherm_is_not_ready_during_a_timed_preset():
    """VTherm keeps a timed preset until its own end, whatever it is sent (#101): Chauffage
    leaves it alone, and says why. Another thermostat has no timed preset."""
    def timed(active: bool) -> dict:
        return {"preset_mode": "boost", "is_ready": True, "timed_preset_manager": {
            "is_active": active, "preset": "boost" if active else None,
            "end_time": "2026-10-12T21:30:00+02:00" if active else None}}
    assert not VTHERM.ready(timed(True))
    assert VTHERM.ready(timed(False))
    assert VTHERM.cause(State("climate.salon", "heat", timed(True))) == "timed_preset"
    assert VTHERM.cause(State("climate.salon", "heat", timed(False))) is None
    assert GENERIC.ready(timed(True))
    assert GENERIC.cause(State("climate.salon", "heat", timed(True))) is None
    # Until when: the timed preset's end, for the warning (#118)
    assert VTHERM.until(State("climate.salon", "heat", timed(True))).isoformat() == "2026-10-12T21:30:00+02:00"
    assert VTHERM.until(State("climate.salon", "heat", timed(False))) is None
    assert GENERIC.until(State("climate.salon", "heat", timed(True))) is None


def test_a_vtherm_s_window_still_says_why_during_a_timed_preset():
    """The window or the auto start/stop says more than the timed preset: the card names it."""
    window = {"is_ready": True, "window_manager": {"window_state": "on"},
              "timed_preset_manager": {"is_active": True, "preset": "boost"}}
    assert VTHERM.cause(State("climate.salon", "heat", window)) == "window"
    assert VTHERM.until(State("climate.salon", "heat", window)) is None  # the window's cause has no end
