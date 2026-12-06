// The condition of a thermostat, in the settings of its page in the panel: a template, and the
// preset it follows while the template is false (docs/thermostats.md, "Condition").
import { afterEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanup, fakeHass, integrationData } from './helpers.mjs';
import { $, $$, settle, text } from './driver.mjs';

afterEach(() => cleanup());

const SALON = 'climate.salon';
const AT_HOME = { template: "{{ is_state('person.alex', 'home') }}", preset: 'frost' };
const conditionCalls = (hass) => hass.events.filter((m) => m.type === 'chauffage/condition/set');

// The dialog, opened as the ⚙ of the thermostat's page opens it
const dialog = async (hass, climate = SALON) => {
  const el = document.createElement('chauffage-settings-dialog');
  document.body.appendChild(el);
  el.hass = hass;
  el.showDialog({ thermostat: climate });
  await settle();
  return el;
};
const withCondition = (thermostat) => {
  const data = integrationData();
  Object.assign(data.thermostats[SALON], thermostat);
  return fakeHass({ data });
};
const type = async (el, selector, value, event = 'input') => {
  const field = $(el, selector);
  field.value = value;
  field.dispatchEvent(new Event(event, { bubbles: true }));
  await settle();
};

describe('the condition of a thermostat', () => {
  test('has its own section, empty by default, with every preset to follow while it is false', async () => {
    const el = await dialog(fakeHass());
    assert.equal(text($(el, '.condition-settings h3')), 'Condition');
    assert.equal($(el, '[data-condition-template]').value, '');
    assert.deepEqual($$(el, '[data-condition-preset] option').map(text), ['Confort', 'Éco', 'Boost', 'Hors-gel']);
    assert.equal($(el, '[data-condition-state]'), null);
    assert.equal($(el, '[data-condition-remove]'), null);
  });

  test('is saved with its template and its preset', async () => {
    const hass = fakeHass();
    const el = await dialog(hass);
    await type(el, '[data-condition-template]', AT_HOME.template);
    await type(el, '[data-condition-preset]', 'frost', 'change');
    $(el, '[data-condition-save]').click();
    await settle();
    assert.deepEqual(conditionCalls(hass).map((m) => [m.entity_id, m.condition]), [[SALON, AT_HOME]]);
  });

  test('says what the thermostat follows now: its preset while the template is false', async () => {
    const el = await dialog(withCondition({ condition: AT_HOME, held: 'frost' }));
    assert.equal($(el, '[data-condition-template]').value, AT_HOME.template);
    assert.equal($(el, '[data-condition-preset]').value, 'frost');
    assert.equal(text($(el, '[data-condition-state]')), 'Faux en ce moment : il suit Hors-gel.');
  });

  test('says what the thermostat follows now: its week while the template is true', async () => {
    const el = await dialog(withCondition({ condition: AT_HOME, held: null }));
    assert.equal(text($(el, '[data-condition-state]')), 'Vrai en ce moment : il suit sa semaine.');
  });

  test('says why its template fails, and that the thermostat follows its week', async () => {
    const el = await dialog(withCondition({ condition: AT_HOME, held: null, condition_error: 'UndefinedError' }));
    assert.equal(text($(el, '[data-condition-state]')), 'Le modèle échoue, il suit sa semaine : UndefinedError');
  });

  test('is removed by its button', async () => {
    const hass = withCondition({ condition: AT_HOME, held: 'frost' });
    const el = await dialog(hass);
    $(el, '[data-condition-remove]').click();
    await settle();
    assert.deepEqual(conditionCalls(hass).map((m) => m.condition), [null]);
  });

  test('shows the error of a refused condition', async () => {
    const hass = fakeHass({ reply: (msg) => {
      if (msg.type === 'chauffage/condition/set') throw { code: 'invalid_format', message: 'invalid template' };
      return null;
    } });
    const el = await dialog(hass);
    await type(el, '[data-condition-template]', '{{ true');
    $(el, '[data-condition-save]').click();
    await settle();
    await settle();
    assert.ok($(el, '.condition-settings .error'));
  });

  test('cannot be changed by a user whose access level does not allow the setup', async () => {
    const data = integrationData();
    data.access_level = 'plan';
    const hass = fakeHass({ data });
    hass.user = { id: 'household', is_admin: false };
    const el = await dialog(hass);
    assert.ok($(el, '[data-condition-template]').disabled);
    assert.ok($(el, '[data-condition-save]').disabled);
  });

  test('is not in the settings of the house', async () => {
    const hass = fakeHass();
    const el = document.createElement('chauffage-settings-dialog');
    document.body.appendChild(el);
    el.hass = hass;
    el.showDialog({});
    await settle();
    assert.equal($(el, '.condition-settings'), null);
  });
});
