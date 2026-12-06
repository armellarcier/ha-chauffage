"""A Versatile Thermostat's timed preset (versatile_thermostat.set_timed_preset), or its manual
override with a duration: VTherm holds the preset until its own end, whatever it is sent
meanwhile, then puts back by itself the preset it had when it started.

Chauffage follows it: the override of the change lasts as long as the timed preset, and when the
timed preset ends, the thermostat gets its slot again (VTherm may have put back a preset the
slot no longer asks for).
"""

from datetime import timedelta

from homeassistant.core import Context
from homeassistant.util import dt as dt_util

from conftest import CTX_USER, MONDAY, Bench, every_day

SALON = "climate.salon"
# Eco, comfort in the evening, eco at night
EVENING = every_day(("00:00", "eco"), ("20:00", "comfort"), ("22:30", "eco"))


def at(hhmm: str, day: int = 0):
    h, m = (int(x) for x in hhmm.split(":"))
    return MONDAY + timedelta(days=day, hours=h, minutes=m)


def manager(preset: str | None, original: str | None, end=None, manual: bool = False) -> dict:
    """VTherm's timed_preset_manager attribute; preset None: no timed preset."""
    return {"timed_preset_manager": {
        "is_active": preset is not None, "preset": preset, "original_preset": original,
        "end_time": end.isoformat() if end else None, "is_manual_override": manual,
        "remaining_time_min": 0, "resume_preset": None, "resume_end_time": None}}


async def start(bench: Bench, hhmm: str = "21:00") -> None:
    await bench.go_to("19:00")
    bench.versatile_thermostat(SALON)
    bench.thermostat(SALON, "eco", **manager(None, None))
    await bench.setup()
    await bench.save_weeks({SALON: {"normal": EVENING}})
    await bench.go_to("20:00")
    bench.thermostat(SALON, "comfort", context=Context(), **manager(None, None))  # it applies comfort
    await bench.hass.async_block_till_done()
    bench.applied()
    await bench.go_to(hhmm)


async def timed_preset(bench: Bench, preset: str, minutes: int, original: str = "comfort",
                       context: Context = CTX_USER) -> None:
    """A person starts a timed preset from the VTherm card: VTherm shows it, and asks it."""
    end = dt_util.now() + timedelta(minutes=minutes)
    bench.thermostat(SALON, preset, context=context, **manager(preset, original, end))
    await bench.hass.async_block_till_done()


async def timed_preset_ends(bench: Bench, restored: str) -> None:
    """VTherm's timer: the timed preset ends, VTherm puts back the preset it had before."""
    bench.thermostat(SALON, restored, context=Context(), **manager(None, None))
    await bench.hass.async_block_till_done(wait_background_tasks=True)


async def test_the_override_of_a_timed_preset_ends_with_it(bench: Bench):
    """Boost for 30 minutes at 21:00: the override ends at 21:30, not after 2 hours."""
    await start(bench)
    await timed_preset(bench, "boost", 30)
    o = bench.overrides()[SALON]
    assert dt_util.parse_datetime(o["end"]) == at("21:30")
    assert o["ends_at"] == "timed_preset"
    await bench.go_to("21:30")
    await timed_preset_ends(bench, "comfort")
    assert bench.overrides() == {}


async def test_a_slot_starting_during_a_short_timed_preset_applies_when_it_ends(bench: Bench):
    """Boost from 22:00 to 23:00, eco at 22:30: VTherm puts back comfort at 23:00, the slot sets
    eco at once (without the fix: comfort until the 2-hour override ends, at midnight)."""
    await start(bench, "22:00")
    await timed_preset(bench, "boost", 60)
    await bench.go_to("22:30")
    await bench.go_to("23:00")
    bench.applied()
    await timed_preset_ends(bench, "comfort")
    assert bench.applied() == {SALON: "eco"}
    assert bench.overrides() == {}


async def test_the_preset_put_back_after_a_long_timed_preset_is_corrected(bench: Bench):
    """Boost for 3 hours at 21:00, started by an automation (no override): eco at 22:30 is sent,
    VTherm swallows it, then puts back comfort at midnight. Chauffage sets eco again (without
    the fix: comfort all night, until 20:00 the next day)."""
    await start(bench)
    await timed_preset(bench, "boost", 180, context=Context(parent_id="01AUTOMATION"))
    assert bench.overrides() == {}
    await bench.go_to("22:30")
    assert bench.applied() == {SALON: "eco"}
    # VTherm keeps boost, asked eco (requested_state)
    bench.thermostat(SALON, "boost", context=Context(), **manager("boost", "comfort", at("00:00", 1)),
                     requested_state={"hvac_mode": "heat", "preset": "eco", "target_temperature": None})
    await bench.hass.async_block_till_done()
    await bench.go_to("00:00", 1)
    await timed_preset_ends(bench, "comfort")
    assert bench.applied() == {SALON: "eco"}


async def test_resuming_the_schedule_ends_the_timed_preset(bench: Bench):
    """Boost for 3 hours, then Resume the schedule on the card: VTherm's timed preset is
    cancelled, or it would keep boost whatever Chauffage sends."""
    await start(bench)
    cancelled = []

    async def cancel(call):
        cancelled.append(call.data["entity_id"])

    bench.hass.services.async_register("versatile_thermostat", "cancel_timed_preset", cancel)
    await timed_preset(bench, "boost", 180)
    await bench.set_override(SALON, None)
    assert cancelled == [SALON]
    assert bench.overrides() == {}


async def test_a_change_by_hand_without_timed_preset_still_lasts_the_override_duration(bench: Bench):
    """Comfort picked by hand (no timed preset): the usual 2 hours."""
    await start(bench)
    bench.thermostat(SALON, "boost", context=CTX_USER, **manager(None, None))
    await bench.hass.async_block_till_done()
    o = bench.overrides()[SALON]
    assert dt_util.parse_datetime(o["end"]) == at("23:00")
    assert o["ends_at"] == "duration"
