// The access level (#99): an admin chooses what users who are not admins may change. Use: the
// overrides, the pause and the active schedule. Plan: also the weeks and the schedules, from the
// cards. Set up: also the Chauffage panel. An admin can always do everything
// (docs/decisions.md, "Who may do what").
import { fakeHass, createCard, cleanup, integrationData, fakeDialogManager, WEEKDAY, WEEKEND } from './helpers.mjs';
import { cutSlot, drawn, settle } from './driver.mjs';
import { act, copyDay, day, save, unsaved } from './driver.mjs';
import { escape, openSchedules, showSchedule, trySave } from './driver.mjs';
import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';

const WEEK = [WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKEND, WEEKEND];
// The salon is scheduled, the bureau is not
const WEEKS = { 'climate.salon': { Normal: WEEK } };
const BOTH = { 'climate.salon': { Normal: WEEK }, 'climate.bureau': { Normal: WEEK } };
const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const $ = (root, selector) => root.shadowRoot.querySelector(selector);
const $$ = (root, selector) => [...root.shadowRoot.querySelectorAll(selector)];
const pointer = (el, type, clientX = 0) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, composed: true, cancelable: true, clientX }));
const geometry = (el) => { el.getBoundingClientRect = () => ({ left: 0, width: 1440, top: 0, right: 1440, bottom: 40, height: 40 }); return el; };
const override = { kind: 'temperature', value: 21.5, start: '2026-10-12T09:30:00+02:00', end: '2026-10-12T11:30:00+02:00', ends_at: 'next_slot' };

// The integration's data at an access level ('admin': an admin, whatever the access level)
function dataAt(level, { weeks = WEEKS, ...more } = {}) {
  return { ...integrationData({ weeks, ...more }), access_level: level === 'admin' ? 'use' : level };
}

// Home Assistant for a user at an access level
function as(level, { weeks, overrides, reply, locale } = {}) {
  const hass = fakeHass({ data: dataAt(level, { weeks, overrides }), reply, ...(locale ? { locale } : {}) });
  if (level !== 'admin') hass.user = { is_admin: false };
  hass.panels = { chauffage: { url_path: 'chauffage', title: 'Chauffage' } };
  hass.entities['switch.salon_control'] = { entity_id: 'switch.salon_control', device_id: 'salon-scheduled' };
  hass.devices = {
    'salon-device': { id: 'salon-device', name: 'Vanne salon', model: 'TRV' },
    'salon-scheduled': { id: 'salon-scheduled', name: 'Salon', model: 'Thermostat programmé' },
  };
  return hass;
}

// The access level changed by an admin: the integration pushes its data again
const changeTo = (hass, level, more = {}) => hass.push(dataAt(level, more));

const card = async (hass, config = {}) => { const card = createCard(hass, { show: ['climate.salon'], group_days: false, ...config }); await settle(); return card; };
const bar = (c, climate = 'climate.salon', d = 0) => geometry($(c, `.bar[data-climate="${climate}"][data-day="${d}"]`));
const dayMenu = async (c, d = 0, climate = 'climate.salon') => {
  $(c, `[data-act="menu"][data-climate="${climate}"][data-day="${d}"]`).click(); await settle();
  return $$(c, '.menu .mi').map((b) => b.dataset.act);
};

describe('the access level in the schedule card', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-12T10:00:00+02:00') })); // a Monday
  afterEach(() => { mock.timers.reset(); cleanup(); });

  test('with Use, the weeks are read-only: no handle, no hint, no copy of a week, and the schedule menu only lists the schedules', async () => {
    const c = await card(as('use'));
    assert.equal($(c, '.handle'), null);
    assert.equal($(c, '.hint'), null);
    assert.equal($(c, '[data-act="copyweek-menu"]'), null);
    await openSchedules(c);
    assert.deepEqual($$(c, '.sched-menu [data-act]').map((el) => el.dataset.act), ['show-schedule', 'show-schedule', 'show-schedule']);
  });

  test('with Use, the schedule menu stays open while Home Assistant sends new states', async () => {
    const hass = as('use');
    const c = await card(hass);
    await openSchedules(c);
    c.hass = { ...hass, states: { ...hass.states } }; await settle();
    assert.ok($(c, '.sched-menu [data-act="show-schedule"]'));
  });

  test('with Use, tapping or dragging a slot changes nothing and opens nothing', async () => {
    const c = await card(as('use'));
    const seg = bar(c).querySelector('.seg[data-idx="1"]');
    pointer(seg, 'pointerdown', 400);
    pointer(seg, 'pointermove', 500);
    pointer(seg, 'pointerup', 500);
    bar(c).querySelector('.seg[data-idx="2"]').click(); await settle();
    assert.equal($(c, '.editor'), null);
    bar(c).querySelector('.seg[data-idx="2"]').click(); await settle(); // a double tap would cut the slot
    assert.equal(unsaved(c), false);
    assert.equal(day(c, 'climate.salon', 0).length, 5);
  });

  test("with Use, a day's ⋮ only offers a new override, on today", async () => {
    const c = await card(as('use'));
    assert.deepEqual(await dayMenu(c, 0), ['override-new']);
    escape(); await settle(); // the menu closed
    assert.ok($(c, '[data-act="menu"][data-day="1"]').disabled, 'nothing to offer on another day');
  });

  test('with Use, a right click on a day opens no copy or paste', async () => {
    const c = await card(as('use'));
    bar(c, 'climate.salon', 1).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 100, clientY: 50 })); await settle();
    assert.equal($(c, '.menu [data-act="copy-day"], .menu [data-act="paste-day"]'), null);
  });

  test('with Use, the overrides, the pause and the active schedule still work', async () => {
    const hass = as('use');
    const c = await card(hass);
    assert.ok((await dayMenu(c, 0)).includes('override-new'));
    act(c, 'override-new', { climate: 'climate.salon' }); await settle();
    assert.ok($(c, '.editor'), 'the override popover opens');
    escape(); await settle();
    await showSchedule(c, 'away');
    $(c, '[data-act="activate-schedule"]').click(); await settle();
    assert.equal(hass.events.at(-1).type, 'chauffage/schedule/activate');
  });

  test('with Plan, the weeks and the schedules are edited from the card', async () => {
    const c = await card(as('plan'));
    assert.ok($(c, '.handle'));
    assert.ok($(c, '.hint'));
    assert.ok($(c, '[data-act="copyweek-menu"]'));
    await openSchedules(c);
    assert.ok($(c, '.sched-menu [data-act="schedule-rename-open"]'));
    assert.ok($(c, '.sched-menu [data-act="schedule-new"]'));
    escape(); await settle();
    assert.deepEqual((await dayMenu(c, 0)).slice(0, 3), ['override-new', 'copy-day', 'paste-day']); // today's row: a new override first
    escape(); await settle(); // the menu closed
    bar(c).querySelector('.seg[data-idx="2"]').click(); await settle();
    assert.ok($(c, '.editor'));
  });

  test('with Plan, no way to the panel: no panel button, no "Set the presets"', async () => {
    const c = await card(as('plan'));
    assert.equal($(c, '.panel-open'), null);
    assert.equal($(c, '.settings-link'), null);
    assert.equal($(c, '[data-navigate^="/chauffage"]'), null);
    await openSchedules(c);
    assert.ok($(c, '[data-act="schedule-rename-open"], [data-act="schedule-move"]'), 'the menu is open');
    assert.equal($(c, '[data-navigate^="/chauffage"]'), null, 'its menu does not open the panel either');
  });

  test('with Plan, the week of a thermostat Chauffage does not schedule stays read-only: editing it would schedule it', async () => {
    const c = await card(as('plan'), { show: ['climate.salon', 'climate.bureau'] });
    assert.ok(bar(c, 'climate.bureau').classList.contains('ro'));
    assert.ok(!bar(c, 'climate.salon').classList.contains('ro'));
    assert.equal(text($(c, '.unscheduled-note')), 'Chauffage ne programme pas Bureau.');
    bar(c, 'climate.bureau').querySelector('.seg').click(); await settle();
    assert.equal($(c, '.editor'), null);
    $(c, '[data-act="copyweek-menu"]').click(); await settle();
    assert.equal($(c, '.copyweek-menu [data-climate="climate.bureau"]'), null, 'no copy to the bureau');
    assert.ok($(c, '.copyweek-menu [data-climate="climate.salon"]'));
  });

  test('with Set up, the card leads to the panel, and schedules a thermostat by editing its week', async () => {
    const c = await card(as('set_up'), { show: ['climate.salon', 'climate.bureau'] });
    assert.ok($(c, '.panel-open[data-navigate="/chauffage"]'));
    assert.ok($(c, '.settings-link[data-navigate="/chauffage/presets"]'));
    assert.ok(!bar(c, 'climate.bureau').classList.contains('ro'));
    assert.match(text($(c, '.unscheduled-note')), /modifiez sa semaine pour le programmer/);
  });

  test('an admin sees everything, whatever the access level', async () => {
    const c = await card(as('admin'), { show: ['climate.salon', 'climate.bureau'] });
    assert.ok($(c, '.panel-open'));
    assert.ok($(c, '.handle'));
    assert.ok(!bar(c, 'climate.bureau').classList.contains('ro'));
    await openSchedules(c);
    assert.ok($(c, '[data-act="schedule-new"]'));
  });

  test('a save refused by the integration says the access level does not allow it', async () => {
    const hass = as('plan', { reply: (msg) => { if (msg.type === 'chauffage/weeks/save') throw { code: 'unauthorized', message: 'Unauthorized' }; return null; } });
    const c = await card(hass);
    await cutSlot(c, 'climate.salon', 0, 12 * 60);
    await save(c);
    assert.equal(text($(c, '.msg')), 'Votre niveau d’accès ne le permet pas.');
  });

  test('in English', async () => {
    const hass = as('plan', { locale: { language: 'en' }, reply: () => { throw { code: 'unauthorized', message: 'Unauthorized' }; } });
    const c = await card(hass);
    await cutSlot(c, 'climate.salon', 0, 12 * 60);
    await save(c);
    assert.equal(text($(c, '.msg')), 'Your access level doesn’t allow this.');
  });

  test('the access level rises: the tools appear without a reload', async () => {
    const hass = as('use');
    const c = await card(hass);
    assert.equal($(c, '.handle'), null);
    changeTo(hass, 'plan'); await settle();
    assert.ok($(c, '.handle'));
    await openSchedules(c);
    assert.ok($(c, '[data-act="schedule-new"]'));
    escape(); await settle();
    changeTo(hass, 'set_up'); await settle();
    assert.ok($(c, '.panel-open'));
  });

  test('the access level drops with weeks not saved: the edits stay until Cancel, but cannot be saved', async () => {
    const hass = as('plan');
    const c = await card(hass);
    await cutSlot(c, 'climate.salon', 0, 12 * 60);
    const edited = day(c, 'climate.salon', 0).length;
    assert.ok($(c, '[data-act="save"]'));
    changeTo(hass, 'use'); await settle();
    assert.equal(unsaved(c), true);
    assert.equal(day(c, 'climate.salon', 0).length, edited, 'the edit is kept');
    assert.equal($(c, '.handle'), null);
    assert.equal($(c, '[data-act="save"]'), null);
    assert.ok($(c, '[data-act="cancel"]'));
    assert.equal(text($(c, '.msg')), 'Votre niveau d’accès ne le permet pas.');
    assert.equal(await trySave(c), false, 'nothing is sent');
    assert.ok(!hass.events.some((m) => m.type === 'chauffage/weeks/save'));
    $(c, '[data-act="cancel"]').click(); await settle();
    assert.equal(unsaved(c), false);
    assert.equal(day(c, 'climate.salon', 0).length, 5);
    assert.equal(text($(c, '.msg')), '');
  });

  test('the access level drops after a copy: the message says the access level, not the copy', async () => {
    const hass = as('plan');
    const c = await card(hass);
    await copyDay(c, 'climate.salon', 0, 'weekend');
    assert.match(text($(c, '.msg')), /copié/);
    changeTo(hass, 'use'); await settle();
    assert.equal(text($(c, '.msg')), 'Votre niveau d’accès ne le permet pas.');
  });
});

describe('the access level in the more-info block', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-12T10:00:00+02:00') }));
  afterEach(() => { mock.timers.reset(); cleanup(); window.history.replaceState(null, '', '/'); });

  const block = async (hass, entity = 'climate.salon') => {
    const el = document.createElement('chauffage-moreinfo');
    document.body.appendChild(el);
    el.entity = entity; await settle();
    el.hass = hass; await settle();
    return el;
  };
  // Dashboards: a view with the salon's thermostat card, then a view with a schedule card
  const withDashboards = (hass, views) => {
    const base = hass.callWS;
    hass.callWS = async (msg) => {
      if (msg.type === 'lovelace/dashboards/list') return [];
      if (msg.type === 'lovelace/config') return { views };
      return base(msg);
    };
    return hass;
  };
  const VIEWS = [
    { title: 'Salon', path: 'salon', cards: [{ type: 'custom:chauffage-thermostat-card', entity: 'climate.salon' }] },
    { title: 'Semaine', path: 'semaine', cards: [{ type: 'custom:chauffage-programme-card', thermostats: ['climate.salon'] }] },
  ];

  test('with Use: the schedule\'s name is text, no "Edit its week", the reason of the end is text', async () => {
    const el = await block(as('use', { overrides: { 'climate.salon': override } }));
    assert.equal($(el, '[data-navigate]'), null);
    assert.equal($(el, '[data-open-settings]'), null);
    assert.equal($(el, '.week[role="link"]'), null);
  });

  test('with Plan, "Edit its week" opens the dashboard view with a schedule card of this thermostat', async () => {
    const hass = withDashboards(as('plan', { overrides: { 'climate.salon': override } }), VIEWS);
    const el = await block(hass);
    await tick();
    assert.equal($(el, '.schedule-line [data-navigate]'), null, 'the schedule\'s page is in the panel');
    assert.equal($(el, '[data-open-settings]'), null);
    const link = $(el, '.foot [data-navigate]');
    assert.equal(text(link), 'Modifier sa semaine');
    assert.equal(link.dataset.navigate, '/lovelace/semaine');
    assert.equal($(el, '.week[role="link"]').dataset.navigate, '/lovelace/semaine');
    link.click(); await settle();
    await tick();
    assert.equal(window.location.pathname, '/lovelace/semaine');
  });

  test('with Plan, no "Edit its week" without a schedule card of this thermostat', async () => {
    const hass = withDashboards(as('plan'), VIEWS.slice(0, 1));
    const el = await block(hass);
    await tick();
    assert.equal($(el, '.foot [data-navigate]'), null);
    assert.equal($(el, '.week[role="link"]'), null);
  });

  test('with Plan, on the view itself, "Edit its week" only closes the dialog', async () => {
    window.history.replaceState(null, '', '/lovelace/semaine');
    const hass = withDashboards(as('plan'), VIEWS);
    const el = await block(hass);
    await tick();
    const closed = [];
    el.addEventListener('hass-more-info', (e) => closed.push(e.detail.entityId));
    const length = window.history.length;
    $(el, '.foot [data-navigate]').click(); await settle();
    await tick();
    assert.deepEqual(closed, [null]);
    assert.equal(window.history.length, length, 'no new page');
  });

  test('with Set up: the panel, the settings, but no device', async () => {
    const el = await block(as('set_up', { overrides: { 'climate.salon': override } }));
    assert.equal($(el, '.foot [data-navigate]').dataset.navigate, '/chauffage/thermostats/climate.salon?week=normal');
    assert.ok($(el, '.schedule-line [data-navigate="/chauffage/schedules/normal"]'));
    assert.ok($(el, '[data-open-settings]'));
    assert.equal($(el, '[data-device]'), null);
  });
});

describe('the access level in the thermostat card', () => {
  afterEach(() => cleanup());
  const cardFor = async (hass, entity) => {
    hass.states['climate.cuisine'] = { state: 'heat', attributes: { friendly_name: 'Cuisine', current_temperature: 18 }, last_updated: '1' };
    const el = document.createElement('chauffage-thermostat-card');
    el.setConfig({ type: 'custom:chauffage-thermostat-card', entity }); await settle();
    document.body.appendChild(el);
    el.hass = hass; await settle();
    await settle();
    return el;
  };

  test('a thermostat Chauffage does not schedule: says so, and Set up schedules it from the panel', async () => {
    const plan = await cardFor(as('plan'), 'climate.cuisine');
    assert.equal(text($(plan, '.msg')), 'Chauffage ne programme pas ce thermostat.');
    assert.equal($(plan, '[data-navigate]'), null);
    cleanup();
    const setUp = await cardFor(as('set_up'), 'climate.cuisine');
    const link = $(setUp, '.msg [data-navigate="/chauffage/thermostats"]');
    assert.equal(text(link), 'Le programmer');
    link.click(); await settle();
    assert.equal(window.location.pathname, '/chauffage/thermostats');
  });

  test('a thermostat Chauffage does not schedule: Schedule it follows the access level without a reload', async () => {
    const hass = as('plan');
    const card = await cardFor(hass, 'climate.cuisine');
    assert.equal($(card, '.msg [data-navigate]'), null);
    changeTo(hass, 'set_up'); await settle();
    card.hass = hass; await settle();
    assert.equal(text($(card, '.msg [data-navigate]')), 'Le programmer');
    changeTo(hass, 'use'); await settle();
    card.hass = hass; await settle();
    assert.equal($(card, '.msg [data-navigate]'), null);
  });
});

describe('the access level in the panel', () => {
  beforeEach(() => {
    mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-14T10:00:00+02:00') });
    window.loadCardHelpers = async () => ({ createCardElement: (config) => Object.assign(document.createElement('div'), { config }) });
  });
  afterEach(() => { mock.timers.reset(); delete window.loadCardHelpers; cleanup(); window.history.replaceState(null, '', '/'); });

  const panel = async (hass, path) => {
    window.history.replaceState(null, '', `/chauffage${path}`);
    const el = document.createElement('chauffage-panel');
    document.body.appendChild(el);
    el.hass = hass; await settle();
    el.panel = hass.panels.chauffage;
    el.route = { prefix: '/chauffage', path };
    await drawn(el);
    return el;
  };
  const list = (el) => $(el, 'chauffage-view-frame');

  test('with Set up: the tabs and the ⚙, but no device and no integration page', async () => {
    const el = await panel(as('set_up', { weeks: BOTH }), '/thermostats');
    assert.equal($$(el, 'nav.tabs .tab').length, 3);
    assert.ok($(el, '.toolbar [data-open-settings]'));
    const view = list(el);
    assert.equal($(view, '.th-foot'), null, 'no integration page');
    $(view, '[data-act="thermostat-more"][data-climate="climate.salon"]').click(); await settle();
    assert.ok($(view, '.th-menu [data-act="thermostat-forget"]'));
    assert.equal($(view, '.th-menu [data-device]'), null);
  });

  test('an admin gets the devices and the integration page', async () => {
    const view = list(await panel(as('admin', { weeks: BOTH }), '/thermostats'));
    assert.ok($(view, '.th-foot [data-navigate="/config/integrations/integration/chauffage"]'));
    $(view, '[data-act="thermostat-more"][data-climate="climate.salon"]').click(); await settle();
    assert.ok($(view, '.th-menu [data-device]'));
  });

  test('admins are told once of the access level, and its Settings open the dialog', async () => {
    const hass = as('admin', { weeks: BOTH });
    const manager = fakeDialogManager(hass);
    const el = await panel(hass, '/thermostats');
    const notice = $(el, '.notice.new-setting');
    assert.match(text(notice), /Nouveau : laissez les utilisateurs non administrateurs programmer les semaines\./);
    notice.querySelector('[data-open-settings]').click(); await settle();
    await tick();
    assert.deepEqual(manager.open, ['chauffage-settings-dialog']);
    assert.equal($(el, '.notice.new-setting'), null, 'told once');
  });
});

describe('the access level in the settings dialog', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-14T10:00:00+02:00') }));
  afterEach(() => { mock.timers.reset(); cleanup(); });

  const settings = async (hass) => {
    const el = document.createElement('chauffage-settings-dialog');
    document.body.appendChild(el);
    el.hass = hass; await settle();
    el.showDialog({});
    await settle();
    return el;
  };
  const choices = (el) => $$(el, '.access-settings [data-access-level]');
  const pick = async (el, value) => {
    const radio = choices(el).find((c) => c.value === value);
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true })); await settle();
  };

  test('an admin chooses the access level among Use, Plan and Set up, the current one checked', async () => {
    const el = await settings(as('admin'));
    assert.equal(text($(el, '.access-settings h3')), 'Niveau d’accès');
    assert.equal(text($(el, '.access-settings .intro')), 'Pour les utilisateurs non administrateurs.');
    assert.deepEqual(choices(el).map((c) => c.value), ['use', 'plan', 'set_up']);
    assert.deepEqual(choices(el).map((c) => c.checked), [true, false, false]);
    assert.deepEqual(choices(el).map((c) => text(c.closest('label').querySelector('.choice-label'))), [
      'Utiliser (par défaut) Dérogations, pause, planning actif',
      'Programmer Aussi les semaines et les plannings, depuis les cartes',
      'Configurer Aussi le panneau Chauffage : préréglages, règles, thermostats Leurs changements touchent toutes les pièces.',
    ]);
  });

  test('the warning of Set up is inside its choice, and always shown', async () => {
    const el = await settings(as('admin'));
    const warning = $(el, '.access-settings .warning');
    assert.equal(text(warning), 'Leurs changements touchent toutes les pièces.');
    assert.equal(warning.closest('label').querySelector('input').value, 'set_up');
  });

  test('a choice is sent at once, and says it is saved', async () => {
    const hass = as('admin');
    const el = await settings(hass);
    await pick(el, 'plan');
    await tick();
    assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', access_level: 'plan' });
    assert.match(text($(el, '.access-settings .saved')), /Enregistré/);
  });

  test('the note on the sidebar shows only while Set up is chosen', async () => {
    const hass = as('admin');
    const el = await settings(hass);
    assert.equal($(el, '.access-settings .sidebar-note'), null);
    hass.push({ ...dataAt('admin'), access_level: 'set_up' }); await settle();
    assert.equal(text($(el, '.access-settings .sidebar-note')), 'Chacun peut masquer Chauffage de sa barre latérale, dans son profil.');
  });

  // Home Assistant may open the dialog before it puts it on the page (the first open after a load)
  const openedBeforeConnected = async (hass, params = {}) => {
    const el = document.createElement('chauffage-settings-dialog');
    el.hass = hass; await settle();
    el.showDialog(params);
    document.body.appendChild(el);
    await settle();
    return el;
  };

  test('opened before Home Assistant puts it on the page, the dialog is filled once there', async () => {
    const el = await openedBeforeConnected(as('admin'));
    assert.deepEqual(choices(el).map((c) => c.checked), [true, false, false]);
    assert.equal($$(el, '.override-settings [data-override-end]').length, 3);
  });

  test('opened from the notice, the dialog scrolls to the access level once it is filled', async () => {
    const scrolled = [];
    const scrollIntoView = window.HTMLElement.prototype.scrollIntoView;
    window.HTMLElement.prototype.scrollIntoView = function record() { scrolled.push([this.className, this.querySelectorAll('[data-access-level]').length]); };
    try {
      await openedBeforeConnected(as('admin'), { section: 'access' });
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
      assert.deepEqual(scrolled, [['access-settings', 3]]);
    } finally {
      window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    }
  });

  test('a user with Set up sets the overrides, not the access level', async () => {
    const el = await settings(as('set_up'));
    assert.ok($(el, '.override-settings'));
    assert.equal($(el, '.access-settings'), null);
    assert.equal($(el, '.foot'), null);
  });

  test('in English', async () => {
    const el = await settings(as('admin', { locale: { language: 'en' } }));
    assert.equal(text($(el, '.access-settings h3')), 'Access level');
    assert.deepEqual(choices(el).map((c) => text(c.closest('label').querySelector('.choice-label'))), [
      'Use (default) Overrides, pause, active schedule',
      'Plan Also the weeks and the schedules, from the cards',
      'Set up Also the Chauffage panel: presets, rules, thermostats Their changes reach every room.',
    ]);
  });
});
