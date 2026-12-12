"""Options (default settings), and what the card sets: presets, per-thermostat mappings."""

from types import MappingProxyType

import pytest

from conftest import CTX_AUTOMATION, KINDS, WEEKDAY, Bench, every_day

SCHEDULES = {"climate.salon": {"normal": [WEEKDAY] * 7}}


async def start(bench: Bench, options: dict | None = None) -> None:
    await bench.go_to("10:00")
    bench.thermostat("climate.salon", "eco", friendly_name="Salon")
    await bench.setup(options)
    await bench.save_weeks(SCHEDULES)
    bench.applied()


# ----- options: a single form -----

async def test_the_options_form(bench: Bench):
    await start(bench)
    options = bench.hass.config_entries.options
    flow = await options.async_init(bench.entry.entry_id)
    assert flow["type"] == "form"
    assert {str(key) for key in flow["data_schema"].schema} == {
        "override_duration", "manual_override_end", "off_override_end", "hvac_mode_control", "use_presets", "show_in_sidebar",
        "sidebar_title", "access_level"}
    result = await options.async_configure(flow["flow_id"], {"override_duration": 30, "manual_override_end": "next_slot",
                                                             "use_presets": True})
    assert result["type"] == "create_entry"
    await bench.hass.async_block_till_done()
    assert bench.runtime.settings.override_duration == 30
    assert bench.runtime.settings.manual_override_end == "next_slot"


async def test_a_change_by_hand_lasts_the_override_duration_by_default(bench: Bench):
    await start(bench)
    flow = await bench.hass.config_entries.options.async_init(bench.entry.entry_id)
    result = await bench.hass.config_entries.options.async_configure(flow["flow_id"], {"override_duration": 120})
    await bench.hass.async_block_till_done()
    assert result["data"]["manual_override_end"] == "duration"


async def test_the_options_form_offers_the_three_ends_of_a_change_by_hand(bench: Bench):
    await start(bench)
    flow = await bench.hass.config_entries.options.async_init(bench.entry.entry_id)
    key = next(k for k in flow["data_schema"].schema if str(k) == "manual_override_end")
    assert flow["data_schema"].schema[key].config["options"] == ["duration", "next_slot_within_duration", "next_slot"]
    # The duration first, then the ends that use it, as in the panel
    assert [str(k) for k in flow["data_schema"].schema][:3] == ["override_duration", "manual_override_end", "off_override_end"]


async def test_without_presets_every_thermostat_is_driven_by_temperature(bench: Bench):
    """VTherm included: it receives the presets' temperatures (and switches to preset "none")."""
    await start(bench, {"use_presets": False})
    await bench.go_to("17:30")
    assert bench.temperature_calls[-1] == ("climate.salon", 20.0)
    assert bench.runtime.read_model.targets_of("climate.salon")["comfort"] == {"temperature": 20.0}


@pytest.mark.parametrize("thermostat_kind", ["vtherm", "standard"])  # a thermostat without presets gets temperatures anyway
async def test_turning_the_thermostat_presets_off_sends_the_temperature_of_the_slot_at_once(bench: Bench):
    """#156: the thermostats do not wait for their next slot. The thermostat's own eco is at
    16 °C: Chauffage's eco, at 17 °C, makes a difference."""
    await bench.go_to("10:00")
    bench.thermostat("climate.salon", "eco", 16.0)
    await bench.setup()
    await bench.save_weeks(SCHEDULES)
    assert bench.applied() == {}  # on its own eco
    flow = await bench.hass.config_entries.options.async_init(bench.entry.entry_id)
    await bench.hass.config_entries.options.async_configure(flow["flow_id"], {"use_presets": False})
    await bench.hass.async_block_till_done()
    assert bench.temperature_calls[-1] == ("climate.salon", 17.0)


@pytest.mark.parametrize("thermostat_kind", KINDS)
async def test_another_option_changed_sends_nothing_to_the_thermostats(bench: Bench):
    """A thermostat a script turned off stays off (#77)."""
    await start(bench)
    bench.thermostat("climate.salon", "eco", state="off", context=CTX_AUTOMATION)
    await bench.hass.async_block_till_done()
    flow = await bench.hass.config_entries.options.async_init(bench.entry.entry_id)
    await bench.hass.config_entries.options.async_configure(flow["flow_id"], {"override_duration": 30})
    await bench.hass.async_block_till_done()
    assert bench.powered() == {}
    assert bench.applied() == {}


# ----- preset temperatures: published by Versatile Thermostat, else learned -----

async def test_the_temperature_of_each_preset_is_learned_while_it_is_active(bench: Bench):
    await start(bench)
    assert (await bench.learned_temperatures())["climate.salon"] == {"eco": 17.0}
    bench.thermostat("climate.salon", "comfort", 20.5)
    await bench.hass.async_block_till_done()
    assert (await bench.learned_temperatures())["climate.salon"] == {"eco": 17.0, "comfort": 20.5}
    # A manual setpoint (preset "none") is not a preset's temperature
    await bench.manual_setpoint("climate.salon", 23)
    assert (await bench.learned_temperatures())["climate.salon"]["comfort"] == 20.5


async def test_a_vtherm_on_another_preset_than_asked_teaches_no_temperature(bench: Bench):
    """VTherm's central mode in frost protection shows frost at 7 °C, while it was asked for
    comfort: 7 °C is not the temperature of comfort (#92)."""
    bench.versatile_thermostat("climate.salon")
    await start(bench)
    bench.thermostat("climate.salon", "frost", 7.0,
                     requested_state={"hvac_mode": "heat", "target_temperature": None, "preset": "comfort"})
    await bench.hass.async_block_till_done()
    assert "comfort" not in (await bench.learned_temperatures())["climate.salon"]


async def test_learned_temperatures_are_given_to_the_card(bench: Bench):
    await start(bench)
    assert bench.runtime.read_model.snapshot()["preset_temperatures"] == {"climate.salon": {"eco": 17.0}}


async def test_the_card_gets_the_temperatures_versatile_thermostat_publishes(bench: Bench):
    """The ones a manual setpoint is compared with: VTherm publishes them in
    preset_temperatures; they win over learned ones."""
    await start(bench)
    bench.thermostat("climate.salon", "eco", preset_temperatures={"eco_temp": 16.5, "comfort_temp": 19.0})
    await bench.hass.async_block_till_done()
    assert bench.runtime.read_model.snapshot()["preset_temperatures"]["climate.salon"] == {"eco": 16.5, "comfort": 19.0}


async def test_a_preset_temperature_changed_on_the_thermostat_reaches_the_card(bench: Bench):
    await start(bench)
    bench.thermostat("climate.salon", "eco", preset_temperatures={"eco_temp": 17.0, "comfort_temp": 19.0})
    await bench.hass.async_block_till_done()
    sent = []
    bench.runtime.installation.add_listener(sent.append)
    bench.thermostat("climate.salon", "eco", preset_temperatures={"eco_temp": 17.0, "comfort_temp": 19.5})
    await bench.hass.async_block_till_done()
    assert sent
    assert bench.runtime.read_model.snapshot()["preset_temperatures"]["climate.salon"]["comfort"] == 19.5


async def test_a_paused_thermostat_still_sends_its_preset_temperatures_to_the_card(bench: Bench):
    await start(bench)
    await bench.runtime.registry.set_paused("climate.salon", True)
    sent = []
    bench.runtime.installation.add_listener(sent.append)
    bench.thermostat("climate.salon", "eco", preset_temperatures={"eco_temp": 17.0, "comfort_temp": 19.5})
    await bench.hass.async_block_till_done()
    assert sent
    assert bench.runtime.read_model.snapshot()["preset_temperatures"]["climate.salon"]["comfort"] == 19.5


async def test_the_card_gets_the_preset_temperatures_of_a_thermostat_not_scheduled_yet(bench: Bench):
    await start(bench)
    bench.thermostat("climate.cuisine", "eco", preset_temperatures={"eco_temp": 16.0, "comfort_temp": 19.0})
    assert bench.runtime.read_model.snapshot()["preset_temperatures"]["climate.cuisine"] == {"eco": 16.0, "comfort": 19.0}


# ----- set from the card (websocket) -----

async def test_the_card_sets_what_a_preset_means_for_a_thermostat(bench: Bench, ws_client):
    await start(bench)
    client = await ws_client(bench.hass)
    await client.send_json_auto_id({"type": "chauffage/mapping/set", "entity_id": "climate.salon",
                                    "mapping": {"eco": {"temperature": 16.5}}})
    assert (await client.receive_json())["success"]
    await bench.hass.async_block_till_done()
    assert bench.temperature_calls[-1] == ("climate.salon", 16.5)
    await client.send_json_auto_id({"type": "chauffage/mapping/set", "entity_id": "climate.salon",
                                    "mapping": {"eco": {"preset_mode": "unknown_climate_preset_is_fine"}, "sleep": {"temperature": 1}}})
    reply = await client.receive_json()
    assert not reply["success"] and reply["error"]["code"] == "invalid_format"


async def test_the_card_edits_the_presets(bench: Bench, ws_client):
    await start(bench)
    presets = [dict(p) for p in bench.presets() if p["id"] != "comfort"]
    presets.append({"name": "Nuit", "color": "#3f51b5", "temperature": 18})
    client = await ws_client(bench.hass)
    await client.send_json_auto_id({"type": "chauffage/presets/set", "presets": presets})
    reply = await client.receive_json()
    assert not reply["success"] and "replacement" in reply["error"]["message"]  # comfort is used
    await client.send_json_auto_id({"type": "chauffage/presets/set", "presets": presets, "replacements": {"comfort": "nuit"}})
    assert (await client.receive_json())["success"]
    assert [lv["id"] for lv in bench.presets()] == ["eco", "boost", "frost", "nuit"]
    assert bench.weeks()["climate.salon"]["normal"][0][1] == ["06:30", "nuit"]


@pytest.mark.parametrize("command", [
    {"type": "chauffage/presets/set", "presets": []},
    {"type": "chauffage/mapping/set", "entity_id": "climate.salon", "mapping": {}},
])
async def test_preset_and_mapping_changes_need_an_admin(bench: Bench, ws_client, command):
    await start(bench)
    client = await ws_client(bench.hass, user="read_only")
    await client.send_json_auto_id(command)
    reply = await client.receive_json()
    assert not reply["success"] and reply["error"]["code"] == "unauthorized"


async def test_what_was_learned_on_a_forgotten_thermostat_is_dropped(bench: Bench):
    await bench.go_to("10:00")
    bench.thermostat("climate.cuisine", "eco")
    await bench.setup()
    await bench.save_weeks({"climate.cuisine": {"normal": every_day(("00:00", "eco"))}})
    assert (await bench.learned_temperatures()) == {"climate.cuisine": {"eco": 17.0}}
    await bench.runtime.registry.forget("climate.cuisine")
    bench.thermostat("climate.cuisine", "comfort")
    await bench.hass.async_block_till_done()
    assert (await bench.learned_temperatures()) == {}


async def test_the_options_form_takes_any_whole_number_of_minutes(bench: Bench):
    """The same rule as the number entity and the panel: 15 minutes are only the arrows' step."""
    await start(bench, {"override_duration": 90})
    flow = await bench.hass.config_entries.options.async_init(bench.entry.entry_id)
    key = next(k for k in flow["data_schema"].schema if str(k) == "override_duration")
    assert flow["data_schema"].schema[key].config["step"] == 1
    result = await bench.hass.config_entries.options.async_configure(flow["flow_id"], {"override_duration": 50})
    assert result["type"] == "create_entry"
    await bench.hass.async_block_till_done()
    assert bench.runtime.settings.override_duration == 50


@pytest.mark.parametrize("duration", [10, 1500])
async def test_the_options_form_refuses_a_duration_out_of_range(bench: Bench, duration):
    await start(bench, {"override_duration": 90})
    flow = await bench.hass.config_entries.options.async_init(bench.entry.entry_id)
    with pytest.raises(Exception):
        await bench.hass.config_entries.options.async_configure(flow["flow_id"], {"override_duration": duration})
    assert bench.runtime.settings.override_duration == 90


async def test_the_options_form_refuses_a_duration_that_is_not_whole_minutes(bench: Bench):
    await start(bench, {"override_duration": 90})
    flow = await bench.hass.config_entries.options.async_init(bench.entry.entry_id)
    result = await bench.hass.config_entries.options.async_configure(flow["flow_id"], {"override_duration": 50.5})
    assert result["type"] == "form"
    assert result["errors"] == {"override_duration": "invalid_override_duration"}
    assert bench.runtime.settings.override_duration == 90


async def test_preset_temperatures_published_as_a_non_dict_mapping_are_ignored(bench: Bench):
    """Only a dict of published preset temperatures counts, as Versatile Thermostat publishes it."""
    await bench.setup()
    bench.thermostat("climate.salon", "eco", preset_temperatures=MappingProxyType({"eco_temp": 16.0}))
    await bench.hass.async_block_till_done()
    state = bench.hass.states.get("climate.salon")
    assert bench.runtime.learner.preset_temperature(state, "eco") != 16.0
