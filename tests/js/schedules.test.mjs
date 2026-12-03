// Managing schedules from the card, with the schedule menu of the header: "New schedule" creates
// a schedule (empty or a copy, then its name), the actions on the schedule shown rename it
// (showing its stable id), move it, delete it (docs/decisions.md, "Schedules").
import { fakeHass, integrationData, createCard, cleanup } from './helpers.mjs';
import { cutSlot, settle } from './driver.mjs';
import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { redraw, unsaved } from './driver.mjs';
import { newSchedule, openScheduleMenuFrom, openSchedules, scheduleShown, showSchedule } from './driver.mjs';

const $ = (card, selector) => card.shadowRoot.querySelector(selector);
const click = (card, selector) => $(card, selector).click();
const menu = (card) => $(card, '.sched-menu');
const schedulesSet = (hass) => hass.events.filter((m) => m.type === 'chauffage/schedules/set');
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const ALL = [{ id: 'normal' }, { id: 'away' }, { id: 'holiday' }];

// The data the integration pushes once a schedule was created
function withSchedule(id, name) {
  const data = integrationData();
  data.schedules = [...data.schedules, { id, name }];
  data.revision = 5;
  return data;
}

// "+", then "Empty" or "Copy of …", then the name and Create
async function create(card, name, { copy = '' } = {}) {
  await newSchedule(card);
  click(card, `[data-act="schedule-pick"][data-copy="${copy}"]`); await settle();
  $(card, 'input[data-sched-name]').value = name;
  click(card, '[data-act="schedule-create"]');
  await flush();
}

async function openMenu(card, id) {
  await showSchedule(card, id);
  await openSchedules(card);
}

afterEach(() => cleanup());

describe('New schedule, in the schedule menu', () => {
  test('offers an empty schedule or a copy of each schedule', async () => {
    const card = createCard(fakeHass()); await settle();
    await newSchedule(card);
    const items = [...card.shadowRoot.querySelectorAll('.sched-menu [data-act="schedule-pick"]')].map((b) => b.textContent.trim());
    assert.deepEqual(items, ['Vide (Éco toute la semaine)', 'Copie de « Normal »', 'Copie de « Absent »', 'Copie de « Vacances »']);
    assert.equal($(card, '.sched-ed'), null); // a menu, not a form under the tabs
  });

  test('an empty schedule, which the card then opens', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await create(card, 'Télétravail');
    assert.deepEqual(schedulesSet(hass), [{ type: 'chauffage/schedules/set', revision: 4, schedules: [...ALL, { name: 'Télétravail' }] }]);
    assert.equal(menu(card), null);
    hass.push(withSchedule('teletravail', 'Télétravail')); await settle();
    assert.equal(scheduleShown(card), 'teletravail');
    assert.equal($(card, '[data-act="schedule-menu"] .head-name').textContent, 'Télétravail');
  });

  test('a copy of a schedule', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await newSchedule(card);
    click(card, '[data-act="schedule-pick"][data-copy="holiday"]'); await settle();
    assert.match(menu(card).textContent, /Copie de « Vacances »/);
    $(card, 'input[data-sched-name]').value = 'Guests';
    click(card, '[data-act="schedule-create"]'); await settle();
    await flush();
    assert.deepEqual(schedulesSet(hass)[0].schedules.at(-1), { name: 'Guests', copy_of: 'holiday' });
  });

  test('a name being typed survives a redraw of the card (every 30 s during an override)', async () => {
    const card = createCard(fakeHass()); await settle();
    await newSchedule(card);
    click(card, '[data-act="schedule-pick"][data-copy=""]'); await settle();
    $(card, 'input[data-sched-name]').value = 'Télé';
    $(card, 'input[data-sched-name]').focus();
    await redraw(card);
    assert.equal($(card, 'input[data-sched-name]').value, 'Télé');
    assert.equal(card.shadowRoot.activeElement, $(card, 'input[data-sched-name]'));
  });

  test('Enter in the name field creates it', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await newSchedule(card);
    click(card, '[data-act="schedule-pick"][data-copy=""]'); await settle();
    const input = $(card, 'input[data-sched-name]');
    input.value = 'Guests';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true })); await settle();
    await flush();
    assert.deepEqual(schedulesSet(hass)[0].schedules.at(-1), { name: 'Guests' });
  });

  test('unsaved edits of the weeks are saved first, then the schedule is created', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await cutSlot(card, 'climate.bureau', 0, 12 * 60);
    await create(card, 'Guests');
    assert.deepEqual(hass.events.map((m) => m.type), ['chauffage/weeks/save', 'chauffage/schedules/set']);
    assert.equal(schedulesSet(hass)[0].revision, 5); // the revision the save produced
    assert.equal(unsaved(card), false);
  });

  test('when saving the edits fails, nothing is created', async () => {
    const hass = fakeHass({ reply: (msg) => { if (msg.type === 'chauffage/weeks/save') throw { code: 'stale', message: 'stale' }; } });
    const card = createCard(hass); await settle();
    await cutSlot(card, 'climate.bureau', 0, 12 * 60);
    await create(card, 'Guests');
    assert.deepEqual(schedulesSet(hass), []);
    assert.match($(card, '.msg').textContent, /modifiés ailleurs/);
  });

  test('a name is needed and must not be taken; the menu stays open', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await create(card, '  ');
    assert.match(menu(card).textContent, /Donnez un nom/);
    $(card, 'input[data-sched-name]').value = 'absent ';
    click(card, '[data-act="schedule-create"]'); await settle();
    await flush();
    assert.deepEqual(schedulesSet(hass), []);
    assert.match(menu(card).textContent, /déjà utilisé/);
  });

  test('an error of the integration is shown', async () => {
    const hass = fakeHass({ reply: (msg) => { if (msg.type === 'chauffage/schedules/set') throw { code: 'invalid_format', message: 'boom' }; } });
    const card = createCard(hass); await settle();
    await create(card, 'Guests');
    assert.match($(card, '.msg').textContent, /boom/);
  });
});

describe('the "⋮" menu of the open schedule', () => {
  test('lists its actions only, without a header', async () => {
    const card = createCard(fakeHass()); await settle();
    await openMenu(card, 'away'); await settle();
    assert.equal(menu(card).querySelector('.mh'), null);
    assert.doesNotMatch(menu(card).textContent, /Identifiant/);
  });

  test('opens the schedule\'s page in the Chauffage panel, not its switch: no user path needs an entity', async () => {
    const card = createCard(fakeHass()); await settle();
    await openMenu(card, 'away'); await settle();
    assert.equal(menu(card).querySelector('[data-more-info]'), null);
    const open = menu(card).querySelector('[data-navigate="/chauffage/schedules/away"]');
    assert.equal(open.textContent.trim(), 'Ouvrir dans Chauffage');
    open.click(); await settle();
    assert.equal(window.location.pathname, '/chauffage/schedules/away');
  });

  test('changes its icon in its switch\'s settings, as for any entity of Home Assistant', async () => {
    const opened = [];
    const intercept = (e) => { opened.push(e.detail); e.stopPropagation(); };
    document.addEventListener('hass-more-info', intercept);
    try {
      const card = createCard(fakeHass()); await settle();
      await openMenu(card, 'away'); await settle();
      const item = menu(card).querySelector('[data-act="schedule-icon"]');
      assert.equal(item.textContent.trim(), 'Changer l’icône…');
      item.click(); await settle();
      assert.deepEqual(opened, [{ entityId: 'switch.chauffage_schedule_away', view: 'settings' }]);
      assert.equal(menu(card), null);
    } finally {
      document.removeEventListener('hass-more-info', intercept);
    }
  });

  test('renames it, showing its id (used by automations)', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await openMenu(card, 'away'); await settle();
    click(card, '[data-act="schedule-rename-open"]'); await settle();
    assert.match(menu(card).textContent, /Identifiant : away/);
    assert.equal($(card, 'input[data-sched-name]').value, 'Absent');
    $(card, 'input[data-sched-name]').value = 'Sortis';
    click(card, '[data-act="schedule-rename"]'); await settle();
    await flush();
    assert.deepEqual(schedulesSet(hass)[0].schedules, [{ id: 'normal' }, { id: 'away', name: 'Sortis' }, { id: 'holiday' }]);
  });

  test('the renamed schedule stays open', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await showSchedule(card, 'away');
    const data = integrationData();
    data.schedules[1].name = 'Sortis';
    data.revision = 5;
    hass.push(data); await settle();
    assert.equal(scheduleShown(card), 'away');
    assert.equal($(card, '[data-act="schedule-menu"] .head-name').textContent, 'Sortis');
  });

  test('moves it up or down the list', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await openMenu(card, 'away'); await settle();
    click(card, '[data-act="schedule-move"][data-dir="-1"]'); await settle();
    await flush();
    assert.deepEqual(schedulesSet(hass)[0].schedules, [{ id: 'away' }, { id: 'normal' }, { id: 'holiday' }]);
    await openMenu(card, 'holiday'); await settle();
    assert.equal($(card, '[data-act="schedule-move"][data-dir="1"]').disabled, true); // already last
  });

  test('a schedule\'s sheet in the panel shows no schedule menu: its menu, opened by the page\'s ⋮, does not move it nor list the schedules', async () => {
    const card = createCard(fakeHass(), { sheet: 'schedule', schedule: 'away' }); await settle();
    assert.equal($(card, '[data-act="schedule-menu"]'), null);
    openScheduleMenuFrom(card); await settle();
    assert.ok($(card, '[data-act="schedule-rename-open"]'));
    assert.equal($(card, '[data-act="schedule-move"]'), null);
    assert.equal($(card, '[data-act="show-schedule"]'), null);
    assert.equal($(card, '[data-act="schedule-new"]'), null);
  });

  test('a menu opened by a button on the right, as the page\'s ⋮ above the card, lines up with the button\'s right edge', async () => {
    const card = createCard(fakeHass(), { sheet: 'schedule', schedule: 'away' }); await settle();
    $(card, 'ha-card').getBoundingClientRect = () => ({ left: 100, right: 900, top: 60, bottom: 700, width: 800 });
    const button = document.createElement('button');
    button.getBoundingClientRect = () => ({ left: 860, right: 892, top: 8, bottom: 40, width: 32 });
    openScheduleMenuFrom(card, button); await settle();
    assert.equal(menu(card).style.right, '8px');
    assert.equal(menu(card).style.left, '');
    assert.equal(menu(card).style.top, '-16px');
  });

  test('deletes it after a confirmation', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await openMenu(card, 'holiday'); await settle();
    click(card, '[data-act="schedule-delete"]'); await settle();
    assert.deepEqual(schedulesSet(hass), []);
    assert.match(menu(card).textContent, /Supprimer « Vacances » et ses semaines/);
    click(card, '[data-act="schedule-delete-confirm"]'); await settle();
    await flush();
    assert.deepEqual(schedulesSet(hass)[0].schedules, [{ id: 'normal' }, { id: 'away' }]);
  });

  test('a schedule used by the activation rules cannot be deleted', async () => {
    const data = { ...integrationData(), rules: [{ template: '{{ true }}', schedule: 'holiday' }], default_schedule: 'away', rule_results: [true] };
    const card = createCard(fakeHass({ data })); await settle();
    for (const id of ['holiday', 'away']) {
      await openMenu(card, id); await settle();
      assert.equal($(card, '[data-act="schedule-delete"]').disabled, true);
      assert.match(menu(card).textContent, /Une règle d’activation utilise ce planning/);
    }
  });

  test('the active schedule cannot be deleted', async () => {
    const card = createCard(fakeHass()); await settle();
    await openMenu(card, 'normal'); await settle();
    assert.equal($(card, '[data-act="schedule-delete"]').disabled, true);
    assert.match(menu(card).textContent, /planning actif ne peut pas être supprimé/);
  });
});

describe('closing the menus', () => {
  test('a click elsewhere, Cancel, or the same button again', async () => {
    const card = createCard(fakeHass()); await settle();
    await openMenu(card, 'away'); await settle();
    click(card, '.legend'); await settle();
    assert.equal(menu(card), null);
    await newSchedule(card);
    click(card, '[data-act="schedule-pick"][data-copy=""]'); await settle();
    click(card, '[data-act="schedule-close"]'); await settle();
    assert.equal(menu(card), null);
    click(card, '[data-act="schedule-menu"]'); await settle();
    click(card, '[data-act="schedule-menu"]'); await settle();
    assert.equal(menu(card), null);
  });

  test('Escape', async () => {
    const card = createCard(fakeHass()); await settle();
    await newSchedule(card);
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' })); await settle();
    assert.equal(menu(card), null);
  });
});

test('with many schedules, the schedule menu scrolls: the header keeps its height', async () => {
  const card = createCard(fakeHass()); await settle();
  const css = card.shadowRoot.querySelector('style').textContent;
  assert.match(css, /\.sched-menu\[role="menu"\], \.thermo-menu \{[^}]*max-height:[^}]*overflow-y:auto/);
});

test('with the access level Use, the schedule menu lists the schedules, without a new schedule or a change (#99)', async () => {
  const hass = fakeHass();
  hass.user = { is_admin: false };
  const card = createCard(hass); await settle();
  await openSchedules(card);
  assert.ok($(card, '[data-act="show-schedule"]'));
  assert.equal($(card, '[data-act="schedule-new"]'), null);
  assert.equal($(card, '[data-act="schedule-rename-open"]'), null);
});

test('in English', async () => {
  const card = createCard(fakeHass({ locale: { language: 'en' } })); await settle();
  await openMenu(card, 'normal'); await settle();
  assert.match(menu(card).textContent, /The active schedule cannot be deleted/);
  click(card, '[data-act="schedule-rename-open"]'); await settle();
  assert.match(menu(card).textContent, /Id: normal/);
});
