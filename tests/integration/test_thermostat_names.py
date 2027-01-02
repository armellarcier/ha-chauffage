"""A thermostat's name, chosen in the panel (#200): a text, or pieces that Home Assistant composes
on the climate entity (its area, its device, its own name…), as the `name` option of a card.
Chauffage only keeps it and gives it to the cards: without one, the cards show the climate's own
name."""

import pytest
from homeassistant.helpers import entity_registry as er

from conftest import KINDS, WEEKDAY, Bench

from custom_components.chauffage.storage import schema

SALON, CUISINE = "climate.salon", "climate.cuisine"
PIECES = [{"type": "area"}, {"type": "text", "text": "–"}, {"type": "entity"}]


@pytest.fixture(params=KINDS)
def thermostat_kind(request) -> str:
    return request.param


async def start(bench: Bench) -> None:
    await bench.go_to("10:00")
    bench.thermostat(SALON, "eco")
    bench.thermostat(CUISINE, "eco")
    await bench.setup()
    await bench.save_weeks({SALON: {"normal": [WEEKDAY] * 7}, CUISINE: {"normal": [WEEKDAY] * 7}})


async def set_name(bench: Bench, ws_client, name, entity_id: str = SALON) -> dict:
    client = await ws_client(bench.hass)
    await client.send_json_auto_id({"type": "chauffage/thermostat/name/set", "entity_id": entity_id, "name": name})
    reply = await client.receive_json()
    await bench.hass.async_block_till_done()
    return reply


def name_of(bench: Bench, entity_id: str = SALON):
    return bench.snapshot()["thermostats"][entity_id].get("name")


@pytest.mark.parametrize("name", ["Salon du bas", PIECES,
                                  [{"type": "floor"}, {"type": "parent_device"}, {"type": "device"}],
                                  {"type": "entity"}],
                         ids=["text", "pieces", "every_kind_of_piece", "a_piece_alone"])
async def test_a_thermostat_gets_a_name_from_the_panel(bench: Bench, ws_client, name):
    await start(bench)
    reply = await set_name(bench, ws_client, name)
    assert reply["success"], reply
    assert name_of(bench) == name
    assert (await bench.stored())["thermostats"][SALON]["name"] == name
    # The other thermostats keep the climate's own name: the card gets no name for them
    assert bench.snapshot()["thermostats"][CUISINE]["name"] is None
    assert "name" not in (await bench.stored())["thermostats"][CUISINE]


async def test_a_name_is_kept_without_the_spaces_around_it(bench: Bench, ws_client):
    await start(bench)
    await set_name(bench, ws_client, "  Salon du bas ")
    assert name_of(bench) == "Salon du bas"


@pytest.mark.parametrize("cleared", [None, "", "   ", []], ids=["none", "empty", "blank", "no_piece"])
async def test_clearing_the_name_gives_back_the_climate_s_own_name(bench: Bench, ws_client, cleared):
    await start(bench)
    await set_name(bench, ws_client, PIECES)
    reply = await set_name(bench, ws_client, cleared)
    assert reply["success"], reply
    assert bench.snapshot()["thermostats"][SALON]["name"] is None
    assert "name" not in (await bench.stored())["thermostats"][SALON]


@pytest.mark.parametrize("name", [
    12, {"type": "room"}, [{"type": "room"}], [{"type": "text"}], [{"type": "text", "text": " "}],
    [{"type": "text", "text": 3}], [{"type": "area", "text": "x"}], ["area"], [{"type": "area"}, None],
], ids=["number", "an_unknown_piece_alone", "unknown_piece", "text_without_text", "blank_text", "text_not_a_string",
        "extra_key", "piece_not_a_dictionary", "none_in_the_list"])
async def test_an_invalid_name_is_refused_and_changes_nothing(bench: Bench, ws_client, name):
    await start(bench)
    await set_name(bench, ws_client, "Salon du bas")
    reply = await set_name(bench, ws_client, name)
    assert not reply["success"] and reply["error"]["code"] == "invalid_format", reply
    assert name_of(bench) == "Salon du bas"


def test_a_name_is_a_text_or_a_list_of_pieces():
    """The stored data's own check, whatever sends the name."""
    assert schema.thermostat_name(PIECES) == PIECES
    assert schema.thermostat_name({"type": "entity"}) == {"type": "entity"}  # one piece, as HA gives it
    for name in (12, {"type": "room"}, ("area",)):
        with pytest.raises(schema.InvalidData):
            schema.thermostat_name(name)


async def test_a_thermostat_not_scheduled_gets_no_name(bench: Bench, ws_client):
    await start(bench)
    bench.thermostat("climate.bureau", "eco")
    reply = await set_name(bench, ws_client, "Bureau", "climate.bureau")
    assert reply["error"]["code"] == "invalid_format"
    assert "climate.bureau" not in await bench.known()


async def test_a_paused_thermostat_keeps_its_name(bench: Bench, ws_client):
    await start(bench)
    await set_name(bench, ws_client, "Salon du bas")
    await bench.runtime.registry.set_paused(SALON, True)
    assert name_of(bench) == "Salon du bas"


async def test_the_name_survives_a_restart(bench: Bench, ws_client):
    await start(bench)
    await set_name(bench, ws_client, PIECES)
    await bench.hass.config_entries.async_reload(bench.entry.entry_id)
    await bench.hass.async_block_till_done()
    assert name_of(bench) == PIECES


async def test_a_forgotten_thermostat_loses_its_name(bench: Bench, ws_client):
    await start(bench)
    await set_name(bench, ws_client, "Salon du bas")
    await bench.runtime.registry.forget(SALON)
    await bench.save_weeks({SALON: {"normal": [WEEKDAY] * 7}})
    assert bench.snapshot()["thermostats"][SALON]["name"] is None


async def test_a_renamed_thermostat_keeps_its_name(bench: Bench, ws_client):
    """The name chosen in the panel lives in the thermostat's data: it follows a new entity id."""
    await bench.go_to("10:00")
    er.async_get(bench.hass).async_get_or_create("climate", "test", "salon", suggested_object_id="salon")
    bench.thermostat(SALON, "eco")
    await bench.setup()
    await bench.save_weeks({SALON: {"normal": [WEEKDAY] * 7}})
    await set_name(bench, ws_client, PIECES)
    er.async_get(bench.hass).async_update_entity(SALON, new_entity_id="climate.sejour")
    bench.hass.states.async_remove(SALON)
    bench.thermostat("climate.sejour", "eco")
    await bench.hass.async_block_till_done()
    assert name_of(bench, "climate.sejour") == PIECES


async def name_every_thermostat(bench: Bench, ws_client, name) -> dict:
    client = await ws_client(bench.hass)
    await client.send_json_auto_id({"type": "chauffage/thermostat/name/set", "name": name})
    reply = await client.receive_json()
    await bench.hass.async_block_till_done()
    return reply


async def test_a_name_is_copied_to_every_thermostat(bench: Bench, ws_client):
    """Apply to all thermostats: the same pieces for every scheduled thermostat, in one change."""
    await start(bench)
    await set_name(bench, ws_client, "Salon du bas")
    reply = await name_every_thermostat(bench, ws_client, PIECES)
    assert reply["success"], reply
    assert name_of(bench, SALON) == name_of(bench, CUISINE) == PIECES
    stored = (await bench.stored())["thermostats"]
    assert stored[SALON]["name"] == stored[CUISINE]["name"] == PIECES


async def test_a_copied_name_stays_each_thermostat_s_own(bench: Bench, ws_client):
    """A copy, not a rule: a thermostat renamed afterwards changes alone."""
    await start(bench)
    await name_every_thermostat(bench, ws_client, PIECES)
    await set_name(bench, ws_client, "Salon du bas")
    assert name_of(bench, SALON) == "Salon du bas"
    assert name_of(bench, CUISINE) == PIECES


async def test_an_invalid_name_is_copied_to_no_thermostat(bench: Bench, ws_client):
    await start(bench)
    reply = await name_every_thermostat(bench, ws_client, [{"type": "room"}])
    assert reply["error"]["code"] == "invalid_format", reply
    assert name_of(bench, SALON) is None and name_of(bench, CUISINE) is None
