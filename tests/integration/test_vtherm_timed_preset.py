"""A Versatile Thermostat's timed preset (#101, the approach of #197 by @arno0392):
`versatile_thermostat.set_timed_preset`, the timed preset of the VTherm card, or VTherm's manual
override with a duration. VTherm holds the preset until its own end, whatever it is sent
meanwhile, then puts back by itself the preset it had when the timed preset started.

Chauffage follows it: the override of a timed preset ends with it, and when the timed preset
ends, the thermostat gets its override or its slot again."""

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
    """climate.salon, a VTherm, on its comfort slot at 20:00, then at `hhmm`."""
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


async def timed_preset(bench: Bench, preset: str, minutes: int, context: Context = CTX_USER) -> None:
    """A timed preset starts: from the VTherm card by default."""
    end = dt_util.now() + timedelta(minutes=minutes)
    bench.thermostat(SALON, preset, context=context, **manager(preset, end, original="comfort"))
    await bench.hass.async_block_till_done()


async def timed_preset_ends(bench: Bench, restored: str = "comfort", context: Context | None = None) -> None:
    """VTherm's timer, or a cancel: VTherm puts back the preset it had before."""
    bench.thermostat(SALON, restored, context=context or Context(), **manager())
    await bench.hass.async_block_till_done(wait_background_tasks=True)


async def test_the_override_of_a_timed_preset_ends_with_it(bench: Bench):
    """A 30-minute boost at 21:00: the override ends at 21:30, not after the override
    duration."""
    await start(bench)
    await timed_preset(bench, "boost", 30)
    override = bench.overrides()[SALON]
    assert override["target"] == {"preset_mode": "boost"}
    assert dt_util.parse_datetime(override["end"]) == at("21:30")
    assert override["ends_at"] == "timed_preset"
    await timed_preset_ends(bench)
    assert bench.overrides() == {}
    assert bench.applied() == {}  # comfort, the slot, is back


async def test_a_slot_that_starts_during_a_timed_preset_applies_when_it_ends(bench: Bench):
    """A boost from 22:00 to 23:00, eco from 22:30: at 23:00 VTherm puts comfort back, and
    Chauffage sends eco. Before #101, the boost override lasted 2 hours, and the card showed it
    after the boost had ended."""
    await start(bench, "22:00")
    await timed_preset(bench, "boost", 60)
    await bench.go_to("22:30")
    assert bench.applied() == {}  # the override holds
    await timed_preset_ends(bench)
    assert bench.overrides() == {}
    assert bench.applied() == {SALON: "eco"}


async def test_a_timed_preset_cancelled_in_vtherm_ends_its_override(bench: Bench):
    """The cancel button of the VTherm card, at 22:40: the eco slot applies at once."""
    await start(bench, "22:00")
    await timed_preset(bench, "boost", 60)
    await bench.go_to("22:40")
    await timed_preset_ends(bench, context=CTX_USER)
    assert bench.overrides() == {}
    assert bench.applied() == {SALON: "eco"}


async def test_a_vtherm_unavailable_during_a_timed_preset_keeps_its_override(bench: Bench):
    """VTherm reloaded during a boost: unavailable for a moment, it publishes no timed preset.
    The timed preset has not ended, so the override stays."""
    await start(bench)
    await timed_preset(bench, "boost", 60)
    bench.thermostat(SALON, "boost", state="unavailable", context=Context())
    await bench.hass.async_block_till_done(wait_background_tasks=True)
    assert bench.overrides()[SALON]["target"] == {"preset_mode": "boost"}


async def test_a_slot_sent_during_a_timed_preset_is_sent_again_when_it_ends(bench: Bench):
    """A 3-hour boost at 21:00, started by an automation: no override, so eco is sent at 22:30.
    VTherm keeps the boost, then puts back comfort at midnight, over eco. Before #101, the room
    stayed on comfort until 20:00 the next day."""
    await start(bench)
    await timed_preset(bench, "boost", 180, context=CTX_AUTOMATION)
    assert bench.overrides() == {}
    await bench.go_to("22:30")
    assert bench.applied() == {SALON: "eco"}
    bench.thermostat(SALON, "eco", context=CTX_AUTOMATION, **manager("boost", at("00:00", 1), original="comfort"))
    await bench.go_to("00:00", 1)
    await timed_preset_ends(bench)
    assert bench.applied() == {SALON: "eco"}


async def test_an_override_the_timed_preset_ends_on_is_kept(bench: Bench):
    """Eco held from the card until midnight. An automation starts a boost, and at its end
    VTherm puts back eco, what the override asks: the override stays, and nothing is sent."""
    await start(bench)
    await bench.set_override(SALON, bench.runtime.overrides.new({"preset_mode": "eco"}, end=at("00:00", 1)))
    bench.thermostat(SALON, "eco", context=CTX_AUTOMATION, **manager())
    await timed_preset(bench, "boost", 30, context=CTX_AUTOMATION)
    bench.applied()
    await timed_preset_ends(bench, "eco")
    assert bench.overrides()[SALON]["target"] == {"preset_mode": "eco"}
    assert bench.applied() == {}


async def test_vtherm_s_manual_override_with_a_duration_ends_the_override_with_it(bench: Bench):
    """VTherm's manual override duration (VTherm 10.6.1): a setpoint changed by hand is a timed
    preset "none" for 45 minutes. Chauffage's override ends with it, not after 2 hours."""
    await start(bench)
    bench.thermostat(SALON, "none", 21.5, context=CTX_USER,
                     **manager("none", at("21:45"), original="comfort", manual=True))
    await bench.hass.async_block_till_done()
    override = bench.overrides()[SALON]
    assert override["target"] == {"temperature": 21.5}
    assert dt_util.parse_datetime(override["end"]) == at("21:45")
    assert override["ends_at"] == "timed_preset"


async def test_a_change_by_hand_without_a_timed_preset_still_lasts_the_override_duration(bench: Bench):
    await start(bench)
    bench.thermostat(SALON, "boost", context=CTX_USER, **manager())
    await bench.hass.async_block_till_done()
    override = bench.overrides()[SALON]
    assert dt_util.parse_datetime(override["end"]) == at("23:00")
    assert override["ends_at"] == "duration"


async def test_an_off_override_during_a_timed_preset_keeps_its_own_end(bench: Bench):
    """Turned off by hand during a boost: off is not the timed preset, so it lasts as an off
    override does."""
    await start(bench)
    await timed_preset(bench, "boost", 30)
    bench.thermostat(SALON, "boost", state="off", context=CTX_USER, **manager("boost", at("21:30"), original="comfort"))
    await bench.hass.async_block_till_done()
    assert bench.overrides()[SALON]["ends_at"] != "timed_preset"


async def test_resuming_the_schedule_cancels_the_timed_preset(bench: Bench):
    """A 3-hour boost, then *Resume the schedule* on the card: VTherm would keep the boost
    whatever Chauffage sends, so Chauffage cancels it, as its own command."""
    await start(bench)
    cancelled = []

    async def cancel(call):
        cancelled.append((call.data["entity_id"], bench.runtime.gateway.is_own(call.context)))

    bench.hass.services.async_register("versatile_thermostat", "cancel_timed_preset", cancel)
    await timed_preset(bench, "boost", 180)
    await bench.set_override(SALON, None)
    assert cancelled == [(SALON, True)]
    assert bench.overrides() == {}


async def test_resuming_the_schedule_without_a_timed_preset_cancels_nothing(bench: Bench):
    await start(bench)
    cancelled = []

    async def cancel(call):
        cancelled.append(call.data["entity_id"])

    bench.hass.services.async_register("versatile_thermostat", "cancel_timed_preset", cancel)
    bench.thermostat(SALON, "boost", context=CTX_USER, **manager())
    await bench.hass.async_block_till_done()
    await bench.set_override(SALON, None)
    assert cancelled == []
