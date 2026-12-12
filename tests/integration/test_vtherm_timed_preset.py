"""A Versatile Thermostat's timed preset is a cause, not an override (#101, the owner's decision
from #197 by @arno0392). VTherm holds a timed preset until its own end, whatever it is sent: the
VTherm card's boost, `versatile_thermostat.set_timed_preset`, or VTherm's manual override with a
duration. Then VTherm puts back by itself the preset it had before.

While a timed preset lasts, the VTherm is not ready, as in central frost protection (#103):
Chauffage makes no override and sends nothing. When the timed preset ends, Chauffage sets the
VTherm to its override or its slot."""

from datetime import timedelta

import pytest
from homeassistant.core import Context
from homeassistant.util import dt as dt_util

from conftest import CTX_AUTOMATION, CTX_USER, KINDS, MONDAY, Bench, every_day

SALON = "climate.salon"
# Eco, comfort in the evening, eco at night
EVENING = every_day(("00:00", "eco"), ("20:00", "comfort"), ("22:30", "eco"))


@pytest.fixture(params=KINDS)
def thermostat_kind(request) -> str:
    return request.param


def at(hhmm: str, day: int = 0):
    h, m = (int(x) for x in hhmm.split(":"))
    return MONDAY + timedelta(days=day, hours=h, minutes=m)


def manager(preset: str | None = None, end=None, original: str | None = None, manual: bool = False) -> dict:
    """VTherm's timed_preset_manager attribute, as VTherm 10.5 publishes it; no preset: no timed
    preset."""
    return {"timed_preset_manager": {
        "is_active": preset is not None, "preset": preset, "original_preset": original,
        "end_time": end.isoformat() if end else None, "is_manual_override": manual,
        "remaining_time_min": 0}}


async def start(bench: Bench, hhmm: str = "21:00") -> None:
    """climate.salon, a VTherm, on its comfort slot from 20:00, then at `hhmm`."""
    bench.needs("vtherm")
    await bench.go_to("19:00")
    bench.versatile_thermostat(SALON)
    bench.thermostat(SALON, "eco", **manager())
    await bench.setup()
    await bench.save_weeks({SALON: {"normal": EVENING}})
    await bench.go_to("20:00")
    bench.thermostat(SALON, "comfort", context=CTX_AUTOMATION, **manager())  # it applies comfort
    await bench.hass.async_block_till_done()
    bench.applied()
    await bench.go_to(hhmm)


async def timed_preset(bench: Bench, preset: str, minutes: int, context: Context = CTX_USER,
                       original: str = "comfort") -> None:
    """A timed preset starts: from the VTherm card by default. VTherm asks it too
    (requested_state)."""
    end = dt_util.now() + timedelta(minutes=minutes)
    bench.thermostat(SALON, preset, context=context, **manager(preset, end, original))
    await bench.hass.async_block_till_done()


async def timed_preset_ends(bench: Bench, restored: str = "comfort", temperature: float | None = None) -> None:
    """VTherm's timer, or a cancel: VTherm puts back the preset it had before."""
    bench.thermostat(SALON, restored, temperature, context=Context(), **manager())
    await bench.hass.async_block_till_done(wait_background_tasks=True)


async def test_a_timed_preset_makes_no_override_and_its_end_sends_the_slot(bench: Bench):
    """A 1-hour boost from the VTherm card at 22:00, eco from 22:30. Chauffage makes no override
    and sends nothing during the boost. At 23:00, VTherm puts back comfort, and Chauffage sends
    eco. Before #101, a 2-hour boost override stayed on the card, and the room kept comfort
    until the next slot."""
    await start(bench, "22:00")
    await timed_preset(bench, "boost", 60)
    assert bench.overrides() == {}
    await bench.go_to("22:30")
    assert bench.applied() == {}
    await bench.go_to("23:00")
    await timed_preset_ends(bench)
    assert bench.applied() == {SALON: "eco"}
    assert bench.overrides() == {}


async def test_a_timed_preset_from_an_automation_ends_on_its_slot(bench: Bench):
    """A 3-hour boost started by an automation at 21:00. Before #101, eco was sent at 22:30 and
    VTherm overwrote it with comfort at the end of the boost, until 20:00 the next day."""
    await start(bench)
    await timed_preset(bench, "boost", 180, context=CTX_AUTOMATION)
    await bench.go_to("22:30")
    assert bench.applied() == {}
    await bench.go_to("00:00", 1)
    await timed_preset_ends(bench)
    assert bench.applied() == {SALON: "eco"}
    assert bench.overrides() == {}


async def test_a_preset_picked_during_a_timed_preset_is_not_an_override(bench: Bench):
    """VTherm keeps the boost whatever it is asked: eco picked during it makes no override, and
    the slot applies at the end."""
    await start(bench)
    await timed_preset(bench, "boost", 30)
    bench.thermostat(SALON, "eco", context=CTX_USER, **manager("boost", at("21:30"), original="comfort"))
    await bench.hass.async_block_till_done()
    assert bench.overrides() == {}
    await timed_preset_ends(bench, "eco")
    assert bench.applied() == {SALON: "comfort"}


async def test_the_end_of_a_timed_preset_on_temperature_slots_sends_the_slot_s_temperature(bench: Bench):
    """On temperature slots, VTherm goes back to its manual preset at the end of the boost, with
    the setpoint from before: Chauffage sends the new slot's temperature."""
    await start(bench, "22:00")
    await bench.runtime.schedules.set_mapping(SALON, {"eco": {"temperature": 17.5}, "comfort": {"temperature": 19.5}})
    bench.thermostat(SALON, "none", 19.5, context=CTX_AUTOMATION, **manager())
    await bench.hass.async_block_till_done()
    bench.applied()
    await timed_preset(bench, "boost", 60, original="none")
    await bench.go_to("22:30")
    assert bench.applied() == {}
    await timed_preset_ends(bench, "none", 19.5)
    assert bench.applied() == {SALON: "17.5"}
    assert bench.overrides() == {}


async def test_an_override_set_before_a_timed_preset_is_set_again_when_it_ends(bench: Bench):
    """Eco held from the card until midnight, then a boost from the VTherm card. The override
    stays, and the VTherm gets it back at the end of the boost."""
    await start(bench)
    await bench.set_override(SALON, bench.runtime.overrides.new({"preset_mode": "eco"}, end=at("00:00", 1)))
    bench.thermostat(SALON, "eco", context=CTX_AUTOMATION, **manager())
    await bench.hass.async_block_till_done()
    bench.applied()
    await timed_preset(bench, "boost", 30, original="eco")
    assert bench.overrides()[SALON]["target"] == {"preset_mode": "eco"}
    await bench.go_to("21:30")
    await timed_preset_ends(bench, "comfort")  # VTherm puts back another preset: the override is sent
    assert bench.applied() == {SALON: "eco"}
    assert bench.overrides()[SALON]["target"] == {"preset_mode": "eco"}


async def test_an_override_that_ends_during_a_timed_preset_leaves_the_slot_at_its_end(bench: Bench):
    """Eco held until 21:20, then a boost until 21:30. The override runs to its own end, and
    the VTherm gets its slot, comfort, at the end of the boost."""
    await start(bench)
    await bench.set_override(SALON, bench.runtime.overrides.new({"preset_mode": "eco"}, end=at("21:20")))
    bench.thermostat(SALON, "eco", context=CTX_AUTOMATION, **manager())
    await bench.hass.async_block_till_done()
    bench.applied()
    await timed_preset(bench, "boost", 30, original="eco")
    await bench.go_to("21:20")
    assert bench.overrides() == {}
    assert bench.applied() == {}
    await bench.go_to("21:30")
    await timed_preset_ends(bench, "eco")
    assert bench.applied() == {SALON: "comfort"}


async def test_a_vtherm_reloaded_during_a_timed_preset_is_left_alone_until_it_ends(bench: Bench):
    """VTherm reloaded during a boost: unavailable for a moment, then back with its boost.
    Chauffage sends nothing until the boost ends."""
    await start(bench)
    await timed_preset(bench, "boost", 30)
    bench.thermostat(SALON, "boost", state="unavailable", context=Context())
    await bench.hass.async_block_till_done()
    await timed_preset(bench, "boost", 29, context=Context())  # back, with its boost
    await bench.hass.async_block_till_done(wait_background_tasks=True)
    assert bench.applied() == {}
    assert bench.overrides() == {}
    await timed_preset_ends(bench, "eco")
    assert bench.applied() == {SALON: "comfort"}


async def test_vtherm_s_manual_override_with_a_duration_is_not_an_override(bench: Bench):
    """VTherm's manual override duration (VTherm 10.6.1): a setpoint turned by hand is a timed
    preset "none" that VTherm ends by itself. At its end, the VTherm gets its slot."""
    await start(bench)
    bench.thermostat(SALON, "none", 21.5, context=CTX_USER,
                     **manager("none", at("21:45"), original="comfort", manual=True))
    await bench.hass.async_block_till_done()
    assert bench.overrides() == {}
    await bench.go_to("21:45")
    await timed_preset_ends(bench, "eco")
    assert bench.applied() == {SALON: "comfort"}
