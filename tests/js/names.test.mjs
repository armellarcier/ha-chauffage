// The name of a thermostat (#200). Each view shows, in this order: the `name` a card gives it,
// else the name chosen in the panel (the thermostat's settings), else the climate's own name
// (friendly_name). A name is a text, or pieces (area, device, entity…) that Home Assistant makes
// into a name from 2025.10 (formatEntityName).
import { afterEach, beforeEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanup, createCard, fakeDialogManager, fakeHass, integrationData, WEEKDAY, WEEKEND, ChauffageProgrammeCard } from './helpers.mjs';
import { $, $$, drawn, openThermostatsMenu, settle, text } from './driver.mjs';

afterEach(() => cleanup());

const WEEK = [WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKEND, WEEKEND];
const BOTH = { 'climate.salon': { Normal: WEEK }, 'climate.bureau': { Normal: WEEK } };
const PIECES = [{ type: 'area' }, { type: 'entity' }];

// The integration's data, with names chosen in the panel: { climate: name }
function named(names) {
  const data = integrationData({ weeks: BOTH });
  for (const [climate, name] of Object.entries(names)) data.thermostats[climate].name = name;
  return data;
}

// Home Assistant from 2025.10, which glues the device's name before the entity's when it gets no
// pieces: "Vanne Salon Salon", the bug of #200
function withFormat(hass) {
  hass.config.version = '2025.11.0';
  hass.formatEntityName = (st, name) => {
    const own = st.attributes.friendly_name;
    if (!name) return `Vanne ${own} ${own}`;
    if (typeof name === 'string') return name;
    return name.map((p) => (p.type === 'area' ? 'Étage' : p.type === 'text' ? p.text : own)).join(' ');
  };
  return hass;
}

const chip = async (card, climate) => {
  await openThermostatsMenu(card);
  return text($(card, `[data-act="show-thermostat"][data-climate="${climate}"] .tm-name`));
};

describe('the name a card shows', () => {
  test('a thermostat is shown with the name chosen in the panel', async () => {
    const card = createCard(fakeHass({ data: named({ 'climate.salon': 'Séjour' }) })); await settle();
    assert.equal(await chip(card, 'climate.salon'), 'Séjour');
    assert.equal(await chip(card, 'climate.bureau'), 'Bureau');
  });

  test('the name a card gives a thermostat comes before the name chosen in the panel', async () => {
    const hass = fakeHass({ data: named({ 'climate.salon': 'Séjour' }) });
    const card = createCard(hass, { thermostats: [{ entity: 'climate.salon', name: 'Pièce de vie' }, 'climate.bureau'] }); await settle();
    assert.equal(await chip(card, 'climate.salon'), 'Pièce de vie');
  });

  test('a name chosen in pieces is made by Home Assistant, from the climate', async () => {
    const hass = withFormat(fakeHass({ data: named({ 'climate.salon': PIECES }) }));
    const card = createCard(hass); await settle();
    assert.equal(await chip(card, 'climate.salon'), 'Étage Salon');
  });

  test('without a name, a thermostat shows its own name, not the device\'s glued before it (#200)', async () => {
    const card = createCard(withFormat(fakeHass({ data: named({}) }))); await settle();
    assert.equal(await chip(card, 'climate.salon'), 'Salon');
    assert.equal(await chip(card, 'climate.bureau'), 'Bureau');
  });

  test('before Home Assistant 2025.10, a name chosen in pieces shows the thermostat\'s own name', async () => {
    const card = createCard(fakeHass({ data: named({ 'climate.salon': PIECES }) })); await settle();
    assert.equal(await chip(card, 'climate.salon'), 'Salon');
  });

  test('the thermostat card shows the name chosen in the panel, unless its own name is set', async () => {
    const hass = fakeHass({ data: named({ 'climate.salon': 'Séjour' }) });
    const card = document.createElement('chauffage-thermostat-card');
    card.setConfig({ type: 'custom:chauffage-thermostat-card', entity: 'climate.salon' });
    document.body.appendChild(card);
    card.hass = hass;
    await settle();
    assert.equal(text($(card, '.tc-name')), 'Séjour');
    card.setConfig({ type: 'custom:chauffage-thermostat-card', entity: 'climate.salon', name: 'Ici' });
    await settle();
    assert.equal(text($(card, '.tc-name')), 'Ici');
  });

  test('the rooms card shows the name chosen in the panel', async () => {
    const hass = fakeHass({ data: named({ 'climate.bureau': 'Bureau du fond' }) });
    const card = document.createElement('chauffage-rooms-card');
    card.setConfig({ type: 'custom:chauffage-rooms-card' });
    document.body.appendChild(card);
    card.hass = hass;
    await settle(); await settle();
    assert.equal(text($(card, '.rc-row[data-entity="climate.bureau"] .rc-name')), 'Bureau du fond');
  });

  test('the card\'s editor says the name chosen in the panel is the one shown when its own name is empty', async () => {
    const editor = ChauffageProgrammeCard.getConfigElement();
    document.body.appendChild(editor);
    editor.hass = fakeHass({ data: named({ 'climate.salon': 'Séjour' }) });
    editor.setConfig({ type: 'custom:chauffage-programme-card', thermostats: ['climate.salon'] });
    await settle();
    $(editor, '.thermostat .edit').click(); await settle();
    assert.equal($(editor, 'ha-form').computeHelper({ name: 'name' }), 'Laisser vide pour « Séjour »');
  });
});

describe('the panel', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-14T10:00:00+02:00') }));
  afterEach(() => mock.timers.reset());

  const panel = async (hass, path) => {
    hass.panels = { chauffage: { url_path: 'chauffage', title: 'Chauffage' } };
    window.history.replaceState(null, '', `/chauffage${path}`);
    const el = document.createElement('chauffage-panel');
    document.body.appendChild(el);
    el.hass = hass;
    el.panel = hass.panels.chauffage;
    el.route = { prefix: '/chauffage', path };
    await drawn(el);
    await settle();
    return el;
  };

  test('the Presets tab sorts the thermostats by the name it shows', async () => {
    const el = await panel(fakeHass({ data: named({ 'climate.salon': 'Atelier' }) }), '/presets');
    const [frame] = $$(el, 'chauffage-view-frame');
    await settle();
    assert.deepEqual($$(frame, 'tr[data-climate]').map((tr) => tr.dataset.climate), ['climate.salon', 'climate.bureau']);
  });

  test('a thermostat\'s page is named with the name chosen', async () => {
    const el = await panel(fakeHass({ data: named({ 'climate.salon': 'Séjour' }) }), '/thermostats/climate.salon');
    assert.equal(text($(el, '[data-fill="crumb"]')), 'Séjour');
  });
});

describe('choosing a name in the thermostat\'s settings', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
  afterEach(() => mock.timers.reset());

  const calls = (hass) => hass.events.filter((m) => m.type === 'chauffage/thermostat/name/set');
  const dialog = async (hass, climate = 'climate.salon') => {
    const el = document.createElement('chauffage-settings-dialog');
    document.body.appendChild(el);
    el.hass = hass;
    el.showDialog({ thermostat: climate });
    await settle();
    return el;
  };
  // What <ha-form> sends when its field changes
  const type = async (el, name) => {
    const form = $(el, '.name-settings ha-form');
    form.dispatchEvent(new CustomEvent('value-changed', { detail: { value: { ...form.data, name } } }));
    await settle();
  };
  const pause = async () => { mock.timers.tick(1000); await settle(); await settle(); };

  test('the dialog has a Name field first, empty when no name is chosen, with the thermostat\'s own name in it', async () => {
    const el = await dialog(fakeHass());
    const form = $(el, '.body > section:first-child ha-form');
    assert.ok(form.closest('.name-settings'));
    assert.deepEqual(form.schema, [{ name: 'name', selector: { text: {} } }]);
    assert.deepEqual(form.data, { entity: 'climate.salon', name: '' });
    assert.equal(form.computeLabel({ name: 'name' }), 'Nom');
    assert.equal(form.computeHelper({ name: 'name' }), 'Laisser vide pour « Salon »');
  });

  test('from Home Assistant 2025.11, the field takes pieces too, from the climate', async () => {
    const hass = withFormat(fakeHass({ data: named({ 'climate.salon': PIECES }) }));
    const el = await dialog(hass);
    const form = $(el, '.name-settings ha-form');
    assert.deepEqual(form.schema, [{ name: 'name', selector: { entity_name: {} }, context: { entity: 'entity' } }]);
    assert.deepEqual(form.data, { entity: 'climate.salon', name: PIECES });
    assert.equal(text($(el, '.title')), 'Étage Salon');
  });

  test('a name typed is sent once the typing stops, and the dialog is titled with it', async () => {
    const hass = fakeHass();
    const el = await dialog(hass);
    await type(el, 'S');
    await type(el, 'Séjour');
    assert.equal(calls(hass).length, 0);
    await pause();
    assert.deepEqual(calls(hass), [{ type: 'chauffage/thermostat/name/set', entity_id: 'climate.salon', name: 'Séjour' }]);
    assert.equal(text($(el, '.title')), 'Séjour');
  });

  test('pieces are sent as they are', async () => {
    const hass = withFormat(fakeHass());
    const el = await dialog(hass);
    await type(el, PIECES);
    await pause();
    assert.deepEqual(calls(hass).at(-1).name, PIECES);
  });

  test('an empty name clears the name: the thermostat shows its own name again', async () => {
    const hass = fakeHass({ data: named({ 'climate.salon': 'Séjour' }) });
    const el = await dialog(hass);
    await type(el, '');
    await pause();
    assert.deepEqual(calls(hass).at(-1), { type: 'chauffage/thermostat/name/set', entity_id: 'climate.salon', name: null });
    assert.equal(text($(el, '.title')), 'Salon');
  });

  test('a space typed at the end of the name stays in the field while the typing goes on', async () => {
    const hass = fakeHass({ reply: (msg) => { if (msg.type === 'chauffage/thermostat/name/set') { hass.push(named({ 'climate.salon': msg.name.trim() })); } return null; } });
    const el = await dialog(hass);
    await type(el, 'Salon ');
    await pause();
    assert.equal($(el, '.name-settings ha-form').data.name, 'Salon ');
  });

  test('a name typed just before closing the dialog is sent', async () => {
    const hass = fakeHass();
    const el = await dialog(hass);
    await type(el, 'Séjour');
    el.closeDialog();
    await settle();
    assert.deepEqual(calls(hass).map((m) => m.name), ['Séjour']);
  });

  test('a name refused by the integration says why, and the name chosen stays', async () => {
    const hass = fakeHass({ data: named({ 'climate.salon': 'Séjour' }),
      reply: (msg) => { if (msg.type === 'chauffage/thermostat/name/set') throw { code: 'unauthorized' }; return null; } });
    const el = await dialog(hass);
    await type(el, 'Autre');
    await pause();
    assert.ok(text($(el, '.name-settings .error')));
    assert.equal($(el, '.name-settings ha-form').data.name, 'Séjour');
  });

  test('a user who may not set up Chauffage sees the name, and cannot change it', async () => {
    const hass = fakeHass({ data: { ...named({ 'climate.salon': 'Séjour' }), access_level: 'plan' } });
    hass.user = { is_admin: false };
    const el = await dialog(hass);
    assert.equal($(el, '.name-settings ha-form').disabled, true);
  });

  test('from the thermostat\'s page, the ⚙ opens the dialog with its Name field', async () => {
    const hass = fakeHass();
    const manager = fakeDialogManager(hass);
    hass.panels = { chauffage: { url_path: 'chauffage', title: 'Chauffage' } };
    window.history.replaceState(null, '', '/chauffage/thermostats/climate.salon');
    const el = document.createElement('chauffage-panel');
    document.body.appendChild(el);
    el.hass = hass;
    el.panel = hass.panels.chauffage;
    el.route = { prefix: '/chauffage', path: '/thermostats/climate.salon' };
    await drawn(el); await settle();
    $(el, '.toolbar [data-thermostat-settings]').click(); await settle(); await settle();
    assert.ok($(manager.dialog('chauffage-settings-dialog'), '.name-settings ha-form'));
  });
});

describe('naming every thermostat at once', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
  afterEach(() => mock.timers.reset());

  const calls = (hass) => hass.events.filter((m) => m.type === 'chauffage/thermostat/name/set');
  const dialog = async (hass, climate = 'climate.salon') => {
    const el = document.createElement('chauffage-settings-dialog');
    document.body.appendChild(el);
    el.hass = hass;
    el.showDialog({ thermostat: climate });
    await settle();
    return el;
  };

  test('Appliquer à tous les thermostats is offered for a name made of pieces, not for a text', async () => {
    const text_ = await dialog(withFormat(fakeHass({ data: named({ 'climate.salon': 'Séjour' }) })));
    assert.equal($(text_, '[data-name-all]'), null);
    cleanup();
    const pieces = await dialog(withFormat(fakeHass({ data: named({ 'climate.salon': PIECES }) })));
    assert.equal(text($(pieces, '[data-name-all]')), 'Appliquer à tous les thermostats');
  });

  test('without another name chosen, the pieces are copied to every thermostat at once', async () => {
    const hass = withFormat(fakeHass({ data: named({ 'climate.salon': PIECES }) }));
    const el = await dialog(hass);
    $(el, '[data-name-all]').click(); await settle(); await settle();
    assert.deepEqual(calls(hass), [{ type: 'chauffage/thermostat/name/set', name: PIECES }]);
    assert.equal($(el, '.hvac-ask'), null);
  });

  test('the thermostats whose chosen name would change are listed first; Annuler changes nothing, Appliquer copies', async () => {
    const hass = withFormat(fakeHass({ data: named({ 'climate.salon': PIECES, 'climate.bureau': 'Labo' }) }));
    const el = await dialog(hass);
    $(el, '[data-name-all]').click(); await settle();
    assert.match(text($(el, '.hvac-ask')), /Ces thermostats changent de nom :.*Labo → Étage Bureau/);
    assert.equal(calls(hass).length, 0);
    [...el.renderRoot.querySelectorAll('.hvac-ask .btn')].find((b) => text(b) === 'Annuler').click(); await settle();
    assert.equal($(el, '.hvac-ask'), null);
    assert.equal(calls(hass).length, 0);
    $(el, '[data-name-all]').click(); await settle();
    $(el, '[data-name-all-confirm]').click(); await settle(); await settle();
    assert.deepEqual(calls(hass), [{ type: 'chauffage/thermostat/name/set', name: PIECES }]);
    assert.equal($(el, '.hvac-ask'), null);
  });

  test('a name made of text pieces only is not offered to every thermostat', async () => {
    const el = await dialog(withFormat(fakeHass({ data: named({ 'climate.salon': [{ type: 'text', text: 'Salon' }] }) })));
    assert.equal($(el, '[data-name-all]'), null);
  });

  test('a user who may not set up Chauffage is not offered to name every thermostat', async () => {
    const hass = withFormat(fakeHass({ data: { ...named({ 'climate.salon': PIECES }), access_level: 'plan' } }));
    hass.user = { is_admin: false };
    const el = await dialog(hass);
    assert.equal($(el, '[data-name-all]'), null);
  });
});

describe('renaming from the Thermostats tab', () => {
  test('a row\'s ⋮ menu has Renommer, which opens the thermostat\'s settings at its name', async () => {
    const hass = fakeHass({ data: named({}) });
    const manager = fakeDialogManager(hass);
    hass.panels = { chauffage: { url_path: 'chauffage', title: 'Chauffage' } };
    window.history.replaceState(null, '', '/chauffage/thermostats');
    const el = document.createElement('chauffage-panel');
    document.body.appendChild(el);
    el.hass = hass;
    el.panel = hass.panels.chauffage;
    el.route = { prefix: '/chauffage', path: '/thermostats' };
    await drawn(el); await settle(); await settle();
    const view = $(el, 'chauffage-view-frame');
    $(view, '[data-act="thermostat-more"][data-climate="climate.salon"]').click(); await settle();
    const rename = $(view, '.th-menu [data-act="thermostat-rename"]');
    assert.equal(text(rename), 'Renommer');
    rename.click(); await settle(); await settle();
    assert.deepEqual(manager.shown.map((d) => [d.dialogTag, d.dialogParams.section, d.dialogParams.thermostat]),
      [['chauffage-settings-dialog', 'name', 'climate.salon']]);
  });
});
