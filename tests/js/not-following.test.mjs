// A thermostat that doesn't follow its schedule (#118): the integration says it, and the card shows
// what Chauffage expects next to what the thermostat does, where it shows the thermostat's state.
import { afterEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanup } from './helpers.mjs';
import { openThermostatsMenu } from './driver.mjs';
import { $, text } from './houses/dom.mjs';
import { cardOf, moreInfo, setup, thermostatCard } from './houses/heater-and-atelier.mjs';

afterEach(() => cleanup());

const SINCE = '2026-10-12T09:00:00+02:00';
// What the integration says of a thermostat that doesn't follow its schedule
const notFollowing = (value) => ({ 'climate.salon': { paused: false, revision: 7, not_following: { preset: null, cause: null, since: SINCE, ...value } } });
// Moved to eco by an automation during a comfort slot
const MOVED = notFollowing({ preset: 'comfort', expected: { preset_mode: 'comfort' }, actual: { hvac_mode: 'heat', preset_mode: 'eco', temperature: 17 } });
const mark = (card) => text($(card, '[data-act="show-thermostat"][data-climate="climate.salon"] .live'));

describe('a thermostat that does not follow its schedule', () => {
  test('its card says what Chauffage expects and what the thermostat does', async () => {
    const tc = await thermostatCard(setup({ thermostats: MOVED }));
    assert.equal(text($(tc, '.tc-state')), '⚠ Prévu Confort · réel Éco');
    // Said once: the block of the schedule under it doesn't say it again
    assert.equal($($(tc, 'chauffage-moreinfo'), '.not-following'), null);
  });

  test('the thermostats menu marks it', async () => {
    const card = await cardOf(setup({ thermostats: MOVED }), { show: ['climate.salon', 'climate.atelier'] });
    await openThermostatsMenu(card);
    assert.equal(mark(card), '⚠');
  });

  test('its more-info block says it above the schedule, and no longer that it follows it', async () => {
    const el = await moreInfo(setup({ thermostats: MOVED }));
    assert.equal(text($(el, '.not-following')), '⚠ Prévu Confort · réel Éco');
    assert.doesNotMatch(text(el.shadowRoot), /Suit le planning/);
  });

  test('a thermostat that follows its schedule shows none of it', async () => {
    const hass = setup();
    assert.doesNotMatch(text($(await thermostatCard(hass), '.tc-state')), /⚠|Prévu/);
    assert.equal($(await moreInfo(hass), '.not-following'), null);
  });

  test('away from its override: the override is what is expected', async () => {
    const hass = setup({
      overrides: { 'climate.salon': { target: { temperature: 21 }, start: SINCE, end: '2026-10-12T23:00:00+02:00' } },
      thermostats: notFollowing({ expected: { temperature: 21 }, actual: { hvac_mode: 'heat', preset_mode: 'none', temperature: 18 } }),
    });
    assert.equal(text($(await thermostatCard(hass), '.tc-state')), '⚠ Prévu 21 °C · réel 18 °C');
  });

  test('a thermostat turned off: its HVAC mode, not its setpoint', async () => {
    const hass = setup({ thermostats: notFollowing({ preset: 'eco', expected: { preset_mode: 'eco' }, actual: { hvac_mode: 'off', preset_mode: 'eco', temperature: 17 } }) });
    hass.states['climate.salon'].state = 'off';
    assert.equal(text($(await thermostatCard(hass), '.tc-state')), '⚠ Prévu Éco · réel Éteint');
  });

  test('a preset of the thermostat is named as the Chauffage preset it gives', async () => {
    const hass = setup({ thermostats: notFollowing({ preset: 'eco', expected: { preset_mode: 'eco' }, actual: { hvac_mode: 'heat', preset_mode: 'boost', temperature: 21 } }) });
    assert.equal(text($(await thermostatCard(hass), '.tc-state')), '⚠ Prévu Éco · réel Boost');
  });

  test('a VTherm in central frost protection says so', async () => {
    const hass = setup({ thermostats: notFollowing({ preset: 'comfort', expected: { preset_mode: 'comfort' }, cause: 'central_frost',
      actual: { hvac_mode: 'heat', preset_mode: 'frost', temperature: 7 } }) });
    assert.equal(text($(await thermostatCard(hass), '.tc-state')), 'Hors-gel central · prévu Confort · réel Hors-gel');
    const card = await cardOf(hass, { show: ['climate.salon', 'climate.atelier'] });
    await openThermostatsMenu(card);
    assert.equal(mark(card), 'hors-gel central');
  });

  test('a VTherm in a timed preset says so, and until when', async () => {
    mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-12T21:00:00+02:00') });
    const hass = setup({ thermostats: notFollowing({ preset: 'eco', expected: { preset_mode: 'eco' }, cause: 'timed_preset',
      until: '2026-10-12T23:00:00.412345+02:00', actual: { hvac_mode: 'heat', preset_mode: 'boost', temperature: 22 } }) });
    assert.equal(text($(await thermostatCard(hass), '.tc-state')), 'Préréglage temporisé jusqu\'à 23:00 · prévu Éco · réel Boost');
    const card = await cardOf(hass, { show: ['climate.salon', 'climate.atelier'] });
    await openThermostatsMenu(card);
    assert.equal(mark(card), 'préréglage temporisé');
    // Tomorrow: the day too
    const tomorrow = setup({ thermostats: notFollowing({ preset: 'eco', expected: { preset_mode: 'eco' }, cause: 'timed_preset',
      until: '2026-10-13T20:00:00+02:00', actual: { hvac_mode: 'heat', preset_mode: 'boost', temperature: 22 } }) });
    assert.equal(text($(await thermostatCard(tomorrow), '.tc-state')), 'Préréglage temporisé jusqu\'à mardi 20:00 · prévu Éco · réel Boost');
    mock.timers.reset();
  });

  test('an air conditioner in another HVAC mode: the HVAC modes say the difference', async () => {
    const hass = setup({ thermostats: notFollowing({ preset: 'comfort', expected: { hvac_mode: 'cool', preset_mode: 'comfort' },
      actual: { hvac_mode: 'heat', preset_mode: 'comfort', temperature: 25 } }) });
    assert.equal(text($(await thermostatCard(hass), '.tc-state')), '⚠ Prévu Clim · Confort · réel Chauffe');
    // Off: its HVAC mode says it, not as another HVAC mode to run in
    const off = setup({ thermostats: notFollowing({ preset: 'comfort', expected: { hvac_mode: 'heat', preset_mode: 'comfort' }, cause: 'window',
      actual: { hvac_mode: 'off', preset_mode: 'comfort', temperature: 20 } }) });
    assert.equal(text($(await thermostatCard(off), '.tc-state')), 'Fenêtre ouverte · prévu Confort · réel Éteint');
  });

  test('a thermostat left alone for an hour says why, and what is expected', async () => {
    const left = (cause, actual) => setup({ thermostats: notFollowing({ preset: 'comfort', expected: { preset_mode: 'comfort' }, cause, actual }) });
    assert.equal(text($(await thermostatCard(left('unavailable', { hvac_mode: 'unavailable', preset_mode: null, temperature: null })), '.tc-state')), 'Indisponible · prévu Confort');
    assert.equal(text($(await thermostatCard(left('not_ready', { hvac_mode: 'off', preset_mode: null, temperature: null })), '.tc-state')), 'Pas prêt · prévu Confort');
  });
});
