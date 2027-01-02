"""A thermostat that doesn't follow its schedule (#118): the integration says it, to the card and
through a binary sensor, and sends nothing more because of it."""

import asyncio
from datetime import timedelta

import pytest
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import Context, CoreState
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from conftest import CTX_AUTOMATION, KINDS, MANUAL_PRESET, PRESET_TEMPERATURES, Bench, every_day

SENSOR = "binary_sensor.salon_not_following_its_schedule"
SCHEDULES = {"climate.salon": {"normal": every_day(("00:00", "eco"), ("06:30", "comfort"), ("08:30", "eco"))}}


@pytest.fixture(params=KINDS)
def thermostat_kind(request) -> str:
    return request.param


async def start(bench: Bench, hhmm: str = "07:00") -> None:
    """climate.salon on its slot: comfort from 06:30 to 08:30, eco otherwise."""
    await bench.go_to("06:00")
    bench.thermostat("climate.salon", "eco")
    await bench.setup()
    await bench.save_weeks(SCHEDULES)
    await bench.go_to("06:30")
    await bench.thermostat_applies("climate.salon", "comfort")  # a valve reports the preset it took
    await bench.go_to(hhmm)


def not_following(bench: Bench) -> dict | None:
    """What the card is told: None while the thermostat follows its schedule."""
    return bench.snapshot()["thermostats"]["climate.salon"]["not_following"]


def watch(bench: Bench) -> list[str]:
    """The states the salon's sensor takes from now on: a warning that flashes shows there."""
    seen: list[str] = []
    bench.hass.bus.async_listen("state_changed", lambda event: seen.append(event.data["new_state"].state)
                                if event.data["entity_id"] == SENSOR and event.data["new_state"] else None)
    return seen


async def test_a_thermostat_on_its_slot_follows_its_schedule(bench: Bench):
    await start(bench)
    assert not_following(bench) is None
    assert bench.hass.states.get(SENSOR).state == "off"


async def test_a_thermostat_changed_by_an_automation_does_not_follow_its_schedule(bench: Bench):
    """An automation's change is no override: the thermostat shows eco during the comfort slot."""
    await start(bench)
    await bench.thermostat_applies("climate.salon", "eco")
    assert bench.overrides() == {}
    await bench.advance(1)  # a new warning comes with the check of the minute
    value = not_following(bench)
    assert value["preset"] == "comfort"
    assert value["cause"] is None
    assert value["actual"]["temperature"] == PRESET_TEMPERATURES["eco"]
    state = bench.hass.states.get(SENSOR)
    assert state.state == "on"
    assert state.attributes["preset"] == "comfort"
    assert state.attributes["since"] == value["since"]
    # Back on its slot: it follows its schedule again
    await bench.thermostat_applies("climate.salon", "comfort")
    assert not_following(bench) is None
    assert bench.hass.states.get(SENSOR).state == "off"


async def test_nothing_is_sent_because_a_thermostat_does_not_follow_its_schedule(bench: Bench):
    await start(bench)
    await bench.thermostat_applies("climate.salon", "eco")
    bench.applied()
    await bench.advance(60)
    assert bench.applied() == {}
    assert not_following(bench) is not None


async def test_a_command_not_applied_yet_is_waited_for_an_hour(bench: Bench):
    """A battery valve may apply a command an hour late: no warning meanwhile."""
    await bench.go_to("06:00")
    bench.thermostat("climate.salon", "eco")
    await bench.setup()
    await bench.save_weeks(SCHEDULES)
    bench.slow.add("climate.salon")
    await bench.go_to("06:30")
    await bench.go_to("07:29")
    assert not_following(bench) is None
    await bench.go_to("07:31")
    assert not_following(bench)["preset"] == "comfort"


async def test_a_thermostat_follows_its_override_rather_than_its_slot(bench: Bench):
    await start(bench)
    await bench.change_on_device("climate.salon", 21)
    assert bench.overrides()["climate.salon"]["target"] == {"temperature": 21}
    assert not_following(bench) is None
    # An automation moves it away from its override
    bench.thermostat("climate.salon", MANUAL_PRESET[bench.kind], 18, context=CTX_AUTOMATION)
    await bench.hass.async_block_till_done()
    await bench.advance(1)  # a new warning comes with the check of the minute
    value = not_following(bench)
    assert value["expected"]["temperature"] == 21
    assert value["actual"]["temperature"] == 18


async def test_a_paused_thermostat_has_no_warning(bench: Bench, entity_registry_enabled_by_default):
    """#218: Home Assistant's Maintenance dashboard lists an unavailable problem sensor. A thermostat
    paused on purpose is no problem: its warning is off, while the sensors of what Chauffage will do
    stay unavailable."""
    await start(bench)
    await bench.thermostat_applies("climate.salon", "eco")
    await bench.runtime.registry.set_paused("climate.salon", True)
    await bench.hass.async_block_till_done()
    assert not_following(bench) is None
    assert bench.hass.states.get(SENSOR).state == "off"
    for entity_id in ("binary_sensor.salon_override", "sensor.salon_planned_preset",
                      "sensor.salon_override_end", "sensor.salon_next_change"):
        assert bench.hass.states.get(entity_id).state == "unavailable"
    # Resumed: Chauffage sets it to its slot, and the warning works as before
    await bench.runtime.registry.set_paused("climate.salon", False)
    await bench.hass.async_block_till_done()
    assert bench.hass.states.get(SENSOR).state == "off"
    await bench.thermostat_applies("climate.salon", "comfort")
    await bench.thermostat_applies("climate.salon", "eco")
    await bench.advance(1)
    assert bench.hass.states.get(SENSOR).state == "on"


async def test_an_unavailable_thermostat_does_not_follow_its_schedule_after_an_hour(bench: Bench):
    """Chauffage leaves an unavailable thermostat alone: no warning for an hour, as at Home
    Assistant's start, then the warning says it is unavailable."""
    await start(bench)
    bench.hass.states.async_set("climate.salon", "unavailable", {}, context=Context())
    await bench.hass.async_block_till_done()
    await bench.advance(59)
    assert not_following(bench) is None
    await bench.advance(2)
    value = not_following(bench)
    assert value["cause"] == "unavailable"
    assert value["preset"] == "comfort"
    assert bench.hass.states.get(SENSOR).state == "on"


async def test_a_thermostat_not_ready_does_not_follow_its_schedule_after_an_hour(bench: Bench):
    """A thermostat that shows neither a setpoint nor a preset is not ready, as a VTherm's first
    state at a restart (#93): left alone, and said to not follow its schedule after an hour."""
    await start(bench)
    bench.hass.states.async_set("climate.salon", "off", {"hvac_modes": ["off", "heat"]}, context=Context())
    await bench.hass.async_block_till_done()
    await bench.advance(59)
    assert not_following(bench) is None
    await bench.advance(2)
    assert not_following(bench)["cause"] == "not_ready"
    # Ready again on its slot: it follows its schedule
    bench.thermostat("climate.salon", "comfort", context=CTX_AUTOMATION)
    await bench.hass.async_block_till_done()
    assert not_following(bench) is None


async def test_a_thermostat_whose_hvac_mode_is_not_controlled_and_turned_off_has_no_warning(bench: Bench):
    """Chauffage leaves alone a thermostat turned off when it doesn't control its HVAC mode
    (#159): that is no fault of the thermostat."""
    await start(bench)
    await bench.runtime.schedules.set_hvac_mode_control(False, "climate.salon")
    await bench.hass.async_block_till_done()
    bench.thermostat("climate.salon", "comfort", state="off", context=CTX_AUTOMATION)
    await bench.hass.async_block_till_done()
    await bench.advance(61)
    assert not_following(bench) is None


async def test_a_thermostat_without_a_slot_now_has_no_warning(bench: Bench):
    """A schedule without a week for this thermostat: nothing is expected."""
    await start(bench)
    await bench.thermostat_applies("climate.salon", "eco")
    await bench.activate_schedule("Away")
    await bench.advance(1)
    assert not_following(bench) is None


async def test_a_schedule_activated_gives_no_warning_while_its_commands_are_pending(bench: Bench):
    """The slots are sent after the schedule is activated: never a warning in between."""
    await start(bench)
    bench.slow.add("climate.salon")
    await bench.save_weeks({"climate.salon": {**SCHEDULES["climate.salon"], "away": every_day(("00:00", "frost"))}})
    seen = watch(bench)
    await bench.activate_schedule("Away")
    await bench.advance(1)
    assert "on" not in seen
    assert not_following(bench) is None


async def test_a_vtherm_with_its_window_open_does_not_follow_its_schedule_and_says_why(bench: Bench):
    """VTherm is read as it was asked: the window is the cause, and the thermostat is off."""
    bench.needs("vtherm")
    bench.versatile_thermostat()
    await start(bench)
    bench.thermostat("climate.salon", "comfort", state="off", context=Context(),
                     requested_state={"hvac_mode": "heat", "target_temperature": None, "preset": "comfort"},
                     specific_states={"hvac_off_reason": "hvac_off_window_detection"})
    await bench.hass.async_block_till_done()
    assert bench.overrides() == {}
    await bench.advance(1)  # a new warning comes with the check of the minute
    value = not_following(bench)
    assert value["cause"] == "window"
    assert value["preset"] == "comfort"
    assert value["actual"]["hvac_mode"] == "off"
    assert bench.hass.states.get(SENSOR).attributes["cause"] == "window"


async def test_no_warning_before_home_assistant_has_started(bench: Bench):
    """During the startup, a thermostat may show anything: Chauffage sets it to its slot once Home
    Assistant has started, and only then says whether it follows its schedule."""
    await bench.go_to("10:00")
    bench.hass.set_state(CoreState.starting)
    bench.thermostat("climate.salon", "comfort")  # Monday 10:00: eco
    await bench.setup()
    bench.slow.add("climate.salon")
    await bench.save_weeks(SCHEDULES)
    bench.thermostat("climate.salon", "boost", context=CTX_AUTOMATION)
    await bench.hass.async_block_till_done()
    await bench.advance(90)
    assert not_following(bench) is None
    bench.hass.set_state(CoreState.running)
    bench.hass.bus.async_fire(EVENT_HOMEASSISTANT_STARTED)
    await bench.hass.async_block_till_done()
    assert not_following(bench) is None  # eco sent, not applied yet
    await bench.advance(61)
    assert not_following(bench)["preset"] == "eco"


async def test_an_override_sent_again_at_home_assistant_start_gives_no_warning(bench: Bench):
    """After an unclean restart, a thermostat may come back on its slot: Chauffage sends its
    override again (#154), and never warns before it has."""
    await start(bench, "10:00")
    before = dict(bench.hass.states.get("climate.salon").attributes)  # eco, the slot
    await bench.change_on_device("climate.salon", 21)
    assert "climate.salon" in bench.overrides()
    seen = watch(bench)
    bench.hass.set_state(CoreState.starting)
    bench.hass.states.async_remove("climate.salon")  # a restart: no state yet
    assert await bench.hass.config_entries.async_reload(bench.entry.entry_id)
    bench.runtime.pause = 0
    bench.hass.states.async_set("climate.salon", "heat", before)
    bench.hass.set_state(CoreState.running)
    bench.hass.bus.async_fire(EVENT_HOMEASSISTANT_STARTED)
    await bench.hass.async_block_till_done()
    assert bench.temperature_calls[-1] == ("climate.salon", 21)  # the override, sent again
    assert "on" not in seen


async def test_a_vtherm_in_central_frost_protection_does_not_follow_its_schedule_and_says_why(bench: Bench):
    """Chauffage leaves a VTherm alone in central frost protection (#103): its cause explains the
    warning rather than hiding it."""
    bench.needs("vtherm")
    bench.versatile_thermostat()
    await start(bench)
    bench.thermostat("climate.salon", "frost", 7.0, context=Context(),
                     specific_states={"is_on": True, "last_central_mode": "Frost protection"},
                     requested_state={"hvac_mode": "heat", "preset": "comfort", "target_temperature": None})
    await bench.hass.async_block_till_done()
    await bench.advance(1)  # a new warning comes with the check of the minute
    value = not_following(bench)
    assert value["cause"] == "central_frost"
    assert value["until"] is None
    assert value["actual"]["preset_mode"] == "frost"


async def test_a_vtherm_in_a_timed_preset_does_not_follow_its_schedule_and_says_until_when(bench: Bench):
    """Chauffage leaves a VTherm alone during its timed preset (#101): the warning says why, and
    until when, at the check of the minute."""
    bench.needs("vtherm")
    bench.versatile_thermostat()
    await start(bench)
    bench.thermostat("climate.salon", "boost", context=Context(), timed_preset_manager={
        "is_active": True, "preset": "boost", "end_time": "2026-10-12T08:00:00.123456+02:00"})
    await bench.hass.async_block_till_done()
    await bench.advance(1)
    value = not_following(bench)
    assert value["cause"] == "timed_preset"
    assert value["until"] == "2026-10-12T08:00:00.123456+02:00"
    assert value["actual"]["preset_mode"] == "boost"


async def test_an_override_set_from_the_card_gives_no_warning(bench: Bench):
    """The thermostat takes the override before Chauffage has recorded it: never a warning."""
    await start(bench)
    seen = watch(bench)
    await bench.set_override("climate.salon", bench.runtime.overrides.new({"temperature": 21.0}, minutes=60))
    assert "on" not in seen
    assert not_following(bench) is None


async def test_a_schedule_activated_during_the_minute_gives_no_warning(bench: Bench):
    """A rule activates a schedule while the slots of the minute are sent: its own slots are sent
    after them, and no warning appears in between."""
    await start(bench)
    bench.slow.add("climate.salon")
    await bench.save_weeks({"climate.salon": {**SCHEDULES["climate.salon"], "away": every_day(("00:00", "frost"))}})
    seen = watch(bench)
    lock = bench.runtime.scheduler.lock
    await lock.acquire()  # the slots of an earlier change are being sent
    target = dt_util.utcnow() + timedelta(minutes=1)
    bench.freezer.move_to(target)
    async_fire_time_changed(bench.hass, target)  # the minute waits for them
    await bench.hass.async_block_till_done()
    activated = bench.hass.async_create_task(bench.hass.services.async_call(
        "select", "select_option", {"entity_id": bench.schedule_entity, "option": "Away"}, blocking=True))
    await asyncio.sleep(0)
    lock.release()
    await activated
    await bench.hass.async_block_till_done(wait_background_tasks=True)
    assert "on" not in seen


async def test_a_vtherm_with_its_window_open_during_an_off_slot_follows_its_schedule(bench: Bench):
    """Off for its window when its slot asks off: it does what is expected."""
    bench.needs("vtherm")
    bench.versatile_thermostat()
    await start(bench)
    await bench.save_weeks({"climate.salon": {"normal": every_day(("00:00", None, {"hvac_mode": "off"}))}})
    bench.thermostat("climate.salon", "eco", state="off", context=Context(),
                     requested_state={"hvac_mode": "off", "target_temperature": None, "preset": "eco"},
                     specific_states={"hvac_off_reason": "hvac_off_window_detection"})
    await bench.hass.async_block_till_done()
    await bench.advance(1)
    assert not_following(bench) is None


async def test_a_thermostat_reporting_while_a_schedule_is_activated_gives_no_warning(bench: Bench):
    """The thermostat reports (its temperature) while a rule activates a schedule: no warning
    before the schedule's slots are sent."""
    await start(bench)
    bench.slow.add("climate.salon")
    await bench.save_weeks({"climate.salon": {**SCHEDULES["climate.salon"], "away": every_day(("00:00", "frost"))}})
    seen = watch(bench)
    lock = bench.runtime.scheduler.lock
    await lock.acquire()  # the slots of the minute are being sent
    bench.thermostat("climate.salon", "comfort", current_temperature=19.5, context=Context())
    await asyncio.sleep(0)
    activated = bench.hass.async_create_task(bench.hass.services.async_call(
        "select", "select_option", {"entity_id": bench.schedule_entity, "option": "Away"}, blocking=True))
    await asyncio.sleep(0)
    lock.release()
    await activated
    await bench.hass.async_block_till_done(wait_background_tasks=True)
    assert "on" not in seen


async def test_an_override_set_while_the_slots_are_sent_is_sent(bench: Bench):
    """The thermostat changes while the override waits for the slots of the minute: the override
    is compared with what it shows then, and sent."""
    await start(bench)
    lock = bench.runtime.scheduler.lock
    await lock.acquire()  # the slots of the minute are being sent
    task = bench.hass.async_create_task(bench.runtime.overrides.set(
        "climate.salon", bench.runtime.overrides.new({"temperature": 20.0}, minutes=60), source="card"))
    await asyncio.sleep(0)
    bench.thermostat("climate.salon", "eco", context=CTX_AUTOMATION)  # the minute sent eco meanwhile
    await asyncio.sleep(0)
    bench.temperature_calls.clear()
    bench.calls.clear()
    lock.release()
    await task
    await bench.hass.async_block_till_done()
    assert bench.calls  # the override went out


async def test_a_thermostat_turned_off_without_setpoint_when_its_hvac_mode_is_not_controlled_has_no_warning(bench: Bench):
    """Some thermostats show no setpoint while off: left alone on purpose, not "not ready"."""
    await start(bench)
    await bench.runtime.schedules.set_hvac_mode_control(False, "climate.salon")
    await bench.hass.async_block_till_done()
    bench.hass.states.async_set("climate.salon", "off", {"hvac_modes": ["off", "heat"]}, context=Context())
    await bench.hass.async_block_till_done()
    await bench.advance(61)
    assert not_following(bench) is None
