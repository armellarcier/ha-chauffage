"""The condition of a thermostat: a template. While it is false, the thermostat follows one preset
instead of its week; once it is true again, its week (docs/decisions.md, "Conditions")."""

import pytest

from conftest import KINDS, WEEKDAY, Bench
from custom_components.chauffage.storage.schema import InvalidData

WEEKS = {"climate.salon": {"normal": [WEEKDAY] * 7}, "climate.bureau": {"normal": [WEEKDAY] * 7}}
HOME = "person.alex"
AT_HOME = {"template": "{{ is_state('person.alex', 'home') }}", "preset": "frost"}


@pytest.fixture(params=KINDS)
def thermostat_kind(request) -> str:
    """Every behavior test runs on each kind of thermostat (VTherm, standard presets, none)."""
    return request.param


async def start(bench: Bench, where: str = "home") -> None:
    await bench.go_to("10:00")
    bench.hass.states.async_set(HOME, where)
    bench.thermostat("climate.salon", "eco")
    bench.thermostat("climate.bureau", "eco")
    await bench.setup()
    await bench.save_weeks(WEEKS)
    bench.applied()


async def set_condition(bench: Bench, entity_id: str, condition: dict | None) -> None:
    """What the card sends when the user saves the condition of a thermostat."""
    await bench.runtime.conditions.set(entity_id, condition)
    await bench.hass.async_block_till_done()


async def person(bench: Bench, where: str) -> None:
    bench.hass.states.async_set(HOME, where)
    await bench.hass.async_block_till_done()


async def restart(bench: Bench) -> None:
    await bench.hass.config_entries.async_reload(bench.entry.entry_id)
    await bench.hass.async_block_till_done()
    bench.runtime.pause = 0


async def test_a_thermostat_whose_condition_is_false_follows_its_preset(bench: Bench):
    await start(bench, "not_home")
    await set_condition(bench, "climate.salon", AT_HOME)
    assert bench.applied() == {"climate.salon": "frost"}
    await bench.go_to("17:30")
    assert bench.applied() == {"climate.bureau": "comfort"}


async def test_a_thermostat_whose_condition_turns_true_goes_back_to_its_slot(bench: Bench):
    await start(bench, "not_home")
    await set_condition(bench, "climate.salon", AT_HOME)
    bench.applied()
    await person(bench, "home")
    assert bench.applied() == {"climate.salon": "eco"}


async def test_a_thermostat_whose_condition_turns_false_follows_its_preset_at_once(bench: Bench):
    await start(bench)
    await set_condition(bench, "climate.salon", AT_HOME)
    assert bench.applied() == {}
    await person(bench, "not_home")
    assert bench.applied() == {"climate.salon": "frost"}


async def test_the_planned_preset_of_a_thermostat_whose_condition_is_false_is_its_preset(bench: Bench):
    await start(bench, "not_home")
    await set_condition(bench, "climate.salon", AT_HOME)
    planned = bench.snapshot()["planned"]["climate.salon"]
    assert planned["preset"] == "frost"
    assert planned["next_start"] is None
    assert bench.scheduled()["climate.salon"]["condition"] == AT_HOME
    assert bench.scheduled()["climate.salon"]["held"] == "frost"
    assert bench.scheduled()["climate.bureau"]["held"] is None


async def test_an_override_wins_over_a_false_condition(bench: Bench):
    await start(bench, "not_home")
    await set_condition(bench, "climate.salon", AT_HOME)
    await bench.hass.services.async_call("chauffage", "set_override",
                                         {"entity_id": "climate.salon", "preset": "comfort", "duration": 60}, blocking=True)
    await bench.hass.async_block_till_done()
    bench.applied()
    await bench.advance(5)
    assert bench.applied() == {}
    await bench.advance(60)
    assert bench.applied() == {"climate.salon": "frost"}


async def test_a_condition_whose_template_fails_is_ignored(bench: Bench):
    await start(bench)
    await set_condition(bench, "climate.salon", {"template": "{{ states.x.y.z | int }}", "preset": "frost"})
    assert bench.applied() == {}
    assert bench.scheduled()["climate.salon"]["held"] is None


async def test_a_condition_is_kept_after_a_restart(bench: Bench):
    await start(bench, "not_home")
    await set_condition(bench, "climate.salon", AT_HOME)
    await restart(bench)
    assert (await bench.stored())["thermostats"]["climate.salon"]["condition"] == AT_HOME
    assert bench.scheduled()["climate.salon"]["held"] == "frost"
    await person(bench, "home")
    assert bench.applied()["climate.salon"] == "eco"


async def test_a_condition_removed_gives_the_thermostat_back_its_week(bench: Bench):
    await start(bench, "not_home")
    await set_condition(bench, "climate.salon", AT_HOME)
    bench.applied()
    await set_condition(bench, "climate.salon", None)
    assert bench.applied() == {"climate.salon": "eco"}
    assert "condition" not in (await bench.stored())["thermostats"]["climate.salon"]


async def test_a_condition_with_an_empty_template_is_removed(bench: Bench):
    await start(bench)
    await set_condition(bench, "climate.salon", AT_HOME)
    await set_condition(bench, "climate.salon", {"template": "  ", "preset": "frost"})
    assert bench.scheduled()["climate.salon"]["condition"] is None


@pytest.mark.parametrize("condition", [
    {"template": "{{ true }}", "preset": "unknown"},
    {"template": "{{ true", "preset": "frost"},
    "frost",
])
async def test_an_invalid_condition_is_refused(bench: Bench, condition):
    await start(bench)
    with pytest.raises(InvalidData):
        await set_condition(bench, "climate.salon", condition)


async def test_a_condition_is_refused_on_a_thermostat_that_is_not_scheduled(bench: Bench):
    await start(bench)
    with pytest.raises(InvalidData):
        await set_condition(bench, "climate.cuisine", AT_HOME)


async def test_a_removed_preset_is_replaced_in_the_conditions(bench: Bench):
    await start(bench, "not_home")
    presets = [*bench.presets(), {"name": "Away", "color": "#123456", "temperature": 12}]
    await bench.runtime.schedules.set_presets(presets)
    away = bench.presets()[-1]["id"]
    await set_condition(bench, "climate.salon", {"template": AT_HOME["template"], "preset": away})
    await bench.runtime.schedules.set_presets(bench.presets()[:-1], {away: "eco"})
    await bench.hass.async_block_till_done()
    assert bench.scheduled()["climate.salon"]["condition"]["preset"] == "eco"
    assert bench.scheduled()["climate.salon"]["held"] == "eco"


async def test_a_paused_thermostat_with_a_false_condition_is_not_driven(bench: Bench):
    await start(bench)
    await set_condition(bench, "climate.salon", AT_HOME)
    await bench.runtime.registry.set_paused("climate.salon", True)
    await person(bench, "not_home")
    assert bench.applied() == {}


async def test_a_preset_used_in_a_condition_cannot_be_removed_without_a_replacement(bench: Bench):
    await start(bench)
    presets = [*bench.presets(), {"name": "Away", "color": "#123456", "temperature": 12}]
    await bench.runtime.schedules.set_presets(presets)
    away = bench.presets()[-1]["id"]
    await set_condition(bench, "climate.salon", {"template": AT_HOME["template"], "preset": away})
    with pytest.raises(InvalidData):
        await bench.runtime.schedules.set_presets(bench.presets()[:-1])
