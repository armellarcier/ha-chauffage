"""Six attributes of the *Planned preset* sensor are deprecated (#125): `next_preset`,
`next_preset_name`, `next_hvac_mode`, `next_start`, `target` and `temperatures`. The sensor itself
stays. A repair lists the automations and scripts that read these attributes, and only them."""

from unittest.mock import patch

import pytest
from homeassistant.helpers import entity_registry as er, issue_registry as ir
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from conftest import Bench, every_day

SENSOR = "sensor.salon_planned_preset"
WEEKS = {"climate.salon": {"normal": every_day(("00:00", "eco"))}}
ISSUE = "deprecated_planned_preset_attributes"


async def start(bench: Bench) -> None:
    await bench.go_to("10:00")
    bench.thermostat("climate.salon", "eco", friendly_name="Salon")
    await bench.setup()
    await bench.save_weeks(WEEKS)


def issues(bench: Bench) -> dict[str, ir.IssueEntry]:
    return {issue_id: issue for (domain, issue_id), issue in ir.async_get(bench.hass).issues.items()
            if domain == "chauffage" and issue_id.startswith("deprecated_planned_preset")}


def automation(*triggers_and_actions: dict, actions: list | None = None) -> dict:
    return {"automation": [{"id": "heating", "alias": "Heating", "triggers": list(triggers_and_actions),
                            "actions": actions or []}]}


async def setup_automation(bench: Bench, config: dict) -> None:
    assert await async_setup_component(bench.hass, "automation", config)
    await start(bench)


async def test_the_planned_preset_sensor_stays_enabled_without_a_repair(bench: Bench):
    """The sensor is not deprecated: its state is the preset of the slot running now (#125)."""
    await start(bench)
    assert er.async_get(bench.hass).async_get(SENSOR).disabled_by is None
    assert issues(bench) == {}


async def test_an_automation_that_reads_the_sensor_s_state_raises_no_repair(bench: Bench):
    """A service call's `target` is not the sensor's attribute."""
    await setup_automation(bench, automation(
        {"trigger": "state", "entity_id": SENSOR, "to": ["comfort", "boost"]},
        actions=[{"action": "climate.set_temperature", "target": {"entity_id": "climate.poele"},
                  "data": {"temperature": "{{ state_attr('sensor.salon_planned_preset', 'temperature') }}"}}]))
    assert issues(bench) == {}


@pytest.mark.parametrize("read", [
    {"trigger": "state", "entity_id": SENSOR, "attribute": "next_preset"},
    {"trigger": "template", "value_template": "{{ state_attr('sensor.salon_planned_preset', 'next_start') }}"},
    {"trigger": "template", "value_template": "{{ states.sensor.salon_planned_preset.attributes.temperatures }}"},
    {"trigger": "template", "value_template": "{{ trigger.from_state.attributes['target'] }}"},
    {"trigger": "state", "entity_id": SENSOR, "attribute": "next_hvac_mode"},
    {"trigger": "template", "value_template": "{{ state_attr('sensor.salon_planned_preset', 'next_preset_name') }}"},
], ids=["state_trigger", "state_attr", "attributes", "trigger_state", "next_hvac_mode", "next_preset_name"])
async def test_an_automation_that_reads_a_deprecated_attribute_raises_the_repair(bench: Bench, read: dict):
    await setup_automation(bench, automation({"trigger": "state", "entity_id": SENSOR}, read))
    issue = issues(bench)[ISSUE]
    assert issue.severity is ir.IssueSeverity.WARNING and not issue.is_fixable
    assert "automation.heating" in issue.translation_placeholders["users"]


async def test_a_script_that_reads_a_deprecated_attribute_raises_the_repair(bench: Bench):
    config = {"script": {"heating": {"sequence": [
        {"condition": "state", "entity_id": SENSOR, "attribute": "next_preset", "state": "comfort"}]}}}
    assert await async_setup_component(bench.hass, "script", config)
    await start(bench)
    users = issues(bench)[ISSUE].translation_placeholders["users"]
    assert "script.heating" in users and "next_preset" in users


async def test_disabling_the_sensor_closes_the_repair(bench: Bench):
    await setup_automation(bench, automation({"trigger": "state", "entity_id": SENSOR, "attribute": "target"}))
    er.async_get(bench.hass).async_update_entity(SENSOR, disabled_by=er.RegistryEntryDisabler.USER)
    await bench.hass.async_block_till_done()
    assert issues(bench) == {}


async def test_an_ignored_repair_stays_ignored(bench: Bench):
    """Checked again at each start and each change of the sensor: the user's *Ignore* is kept."""
    await setup_automation(bench, automation({"trigger": "state", "entity_id": SENSOR, "attribute": "target"}))
    ir.async_ignore_issue(bench.hass, "chauffage", ISSUE, True)
    er.async_get(bench.hass).async_update_entity(SENSOR, name="Planned")
    await bench.hass.async_block_till_done()
    assert issues(bench)[ISSUE].dismissed_version is not None


async def test_the_repair_follows_the_automations_once_they_are_reloaded(bench: Bench):
    await setup_automation(bench, automation({"trigger": "state", "entity_id": SENSOR}))
    assert issues(bench) == {}
    with patch("custom_components.chauffage.repairs.raw_configs",
               return_value={"automation.heating": {"triggers": [{"entity_id": SENSOR, "attribute": "next_start"}]}}):
        bench.hass.bus.async_fire("automation_reloaded")
        await bench.hass.async_block_till_done()
    assert "automation.heating" in issues(bench)[ISSUE].translation_placeholders["users"]


async def add_template_helper(bench: Bench, state: str) -> MockConfigEntry:
    """A template sensor created in the UI, as Settings → Helpers → Template makes it."""
    entry = MockConfigEntry(domain="template", title="Prochain",
                            options={"template_type": "sensor", "name": "Prochain", "state": state})
    entry.add_to_hass(bench.hass)
    assert await bench.hass.config_entries.async_setup(entry.entry_id)
    await bench.hass.async_block_till_done()
    return entry


async def test_a_template_helper_that_reads_a_deprecated_attribute_raises_the_repair(bench: Bench):
    await add_template_helper(bench, "{{ state_attr('sensor.salon_planned_preset', 'next_preset') }}")
    await start(bench)
    users = issues(bench)[ISSUE].translation_placeholders["users"]
    assert "sensor.prochain: next_preset" in users


async def test_a_template_helper_that_reads_the_sensor_s_state_raises_no_repair(bench: Bench):
    """A helper that reads another entity's `target` is not reading the sensor."""
    await add_template_helper(bench, "{{ states('sensor.salon_planned_preset') }} {{ state_attr('climate.salon', 'target') }}")
    await start(bench)
    assert issues(bench) == {}


async def test_the_repair_follows_the_template_helpers_created_and_deleted(bench: Bench):
    await start(bench)
    entry = await add_template_helper(bench, "{{ states.sensor.salon_planned_preset.attributes.next_start }}")
    assert "sensor.prochain" in issues(bench)[ISSUE].translation_placeholders["users"]
    await bench.hass.config_entries.async_remove(entry.entry_id)
    await bench.hass.async_block_till_done()
    assert issues(bench) == {}


async def test_an_automation_that_reads_a_deprecated_attribute_only_in_a_template_raises_the_repair(bench: Bench):
    await setup_automation(bench, automation(
        {"trigger": "time", "at": "06:00:00"},
        actions=[{"variables": {"t": "{{ state_attr('sensor.salon_planned_preset', 'target') }}"}}]))
    assert "automation.heating: target" in issues(bench)[ISSUE].translation_placeholders["users"]


async def test_a_template_helper_that_never_names_the_sensor_raises_no_repair(bench: Bench):
    """`attributes.target` of another entity: the helper does not read Chauffage."""
    await add_template_helper(bench, "{{ states.climate | selectattr('attributes.target', 'defined') | list | count }}")
    await start(bench)
    assert issues(bench) == {}
