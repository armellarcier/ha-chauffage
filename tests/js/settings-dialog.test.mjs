// The settings dialog (#83): Chauffage's settings, opened on top of the view the user is on (the
// card, the more-info dialog, the panel), without leaving it. Closing it, or the browser's Back,
// returns to that view as it was.
import { fakeHass, createCard, cleanup, integrationData, fakeDialogManager, WEEKDAY, WEEKEND } from './helpers.mjs';
import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { drawn, settle } from './driver.mjs';
import { redrawDialog } from './driver.mjs';

const WEEK = [WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKEND, WEEKEND];
const WEEKS = { 'climate.salon': { Normal: WEEK }, 'climate.bureau': { Normal: WEEK } };
const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
// The next event of this type on the window, or a failure after `ms`: a slow machine waits longer
const nextEvent = (type, ms = 3000) => new Promise((resolve, reject) => {
  const done = (e) => {
    clearTimeout(timer);
    window.removeEventListener(type, done);
    resolve(e);
  };
  const timer = setTimeout(() => {
    window.removeEventListener(type, done);
    reject(new Error(`no ${type} after ${ms} ms`));
  }, ms);
  window.addEventListener(type, done);
});
const $ = (root, selector) => root.shadowRoot.querySelector(selector);
const $$ = (root, selector) => [...root.shadowRoot.querySelectorAll(selector)];

function setup(more = {}) {
  const hass = fakeHass({ weeks: WEEKS, ...more });
  hass.panels = { chauffage: { url_path: 'chauffage', title: 'Chauffage' } };
  return hass;
}

// The dialog, opened as Home Assistant's dialog manager opens it
async function settings(hass) {
  const el = document.createElement('chauffage-settings-dialog');
  document.body.appendChild(el);
  el.hass = hass;
  el.showDialog({});
  await settle();
  return el;
}
// The dialog is open: its frame (Home Assistant's dialog, or the browser's) is shown
const isOpen = (el) => !!el && !!el.shadowRoot.querySelector('.frame[open]');

describe('the settings dialog', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-14T10:00:00+02:00') })); // a Wednesday
  afterEach(() => { mock.timers.reset(); cleanup(); window.history.replaceState(null, '', '/'); });

  describe('overrides (#83)', () => {
    // The duration is a stepped field, the same as the end of an override
    const withSettings = (settings, more = {}) => {
      const data = { ...integrationData({ weeks: WEEKS, language: (more.locale || {}).language || 'fr' }), ...settings };
      return setup({ data, ...more });
    };
    const section = (el) => $(el, '.override-settings');
    const choices = (el) => $$(el, '.override-settings [data-override-end]');
    const label = (el, value) => text(choices(el).find((c) => c.value === value).closest('label').querySelector('.choice-label'));
    const change = (radio) => {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    };

    test('short and plain, as Home Assistant\'s settings: a heading, one line, the duration, the choices, a line for off, one note', async () => {
      const el = await settings(withSettings({}));
      assert.equal(text($(el, '.override-settings h3')), 'Dérogations');
      assert.equal(text($(el, '.override-settings .intro')),
        'Une consigne changée à la main devient une dérogation. Choisissez combien de temps elle dure.');
      assert.equal(text($(el, '.override-settings .duration-row label')), 'Durée');
      assert.equal($(el, '.override-settings [role="radiogroup"]').getAttribute('aria-label'), 'Fin des dérogations');
      // Labels only: the explanations and the examples are in the README
      assert.deepEqual($$(el, '.override-settings .end-choices .choice').map((c) => text(c)),
        ['Pendant 2 h (par défaut)', 'Pendant 2 h, ou moins si un créneau commence avant', "Jusqu'au prochain créneau"]);
      // Then the same choices, in the same order, for a thermostat turned off (#91): one name
      // for this setting everywhere, and a line that says it applies to automations too
      assert.equal(text($(el, '.override-settings .off-end-title')), 'Thermostat éteint');
      assert.deepEqual($$(el, '.override-settings .off-end-choices .choice').map((c) => text(c)),
        ['Pendant 2 h', 'Pendant 2 h, ou moins si un créneau commence avant', "Jusqu'au prochain créneau (par défaut)"]);
      assert.deepEqual($$(el, '.override-settings p').map((p) => text(p)), [
        'Une consigne changée à la main devient une dérogation. Choisissez combien de temps elle dure.',
        "À la main, depuis la carte, ou par une automatisation qui l'éteint sans donner de fin.",
        'Un créneau qui commence dans moins de 15 min ne compte pas.',
      ]);
      assert.doesNotMatch(text(section(el)), /Par exemple|Salon/);
    });

    test('the end of off overrides: until the next slot by default, sent at once when changed', async () => {
      const hass = withSettings({});
      const el = await settings(hass);
      const off = () => $$(el, '.override-settings [data-off-override-end]');
      assert.deepEqual(off().map((c) => `${c.value}${c.checked ? ' ✓' : ''}`), ['duration', 'next_slot_within_duration', 'next_slot ✓']);
      change(off()[0]);
      await settle();
      assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', off_override_end: 'duration' });
      assert.equal(off()[0].checked, true);
    });

    test('the choices carry the user\'s duration and mark the default; the current one is checked', async () => {
      const el = await settings(withSettings({}));
      assert.deepEqual(choices(el).map((c) => c.value), ['duration', 'next_slot_within_duration', 'next_slot']);
      assert.deepEqual(choices(el).map((c) => c.checked), [true, false, false]);
      assert.equal(label(el, 'duration'), 'Pendant 2 h (par défaut)');
      assert.equal(label(el, 'next_slot_within_duration'), 'Pendant 2 h, ou moins si un créneau commence avant');
      assert.equal(label(el, 'next_slot'), "Jusqu'au prochain créneau");
      cleanup();
      const short = await settings(withSettings({ override_duration: 90 }));
      assert.equal(label(short, 'duration'), 'Pendant 1 h 30 (par défaut)');
      assert.equal(label(short, 'next_slot_within_duration'), 'Pendant 1 h 30, ou moins si un créneau commence avant');
    });

    test('the duration comes first, above the choices that use it', async () => {
      const el = await settings(withSettings({}));
      const duration = $(el, '.override-settings input[data-override-duration]');
      assert.ok(duration.compareDocumentPosition(choices(el)[0]) & Node.DOCUMENT_POSITION_FOLLOWING);
    });

    test('one note under the choices, always: the 15 minutes', async () => {
      for (const end of ['duration', 'next_slot_within_duration', 'next_slot']) {
        const el = await settings(withSettings({ manual_override_end: end }));
        assert.equal(text($(el, '.override-settings .slot-note')), 'Un créneau qui commence dans moins de 15 min ne compte pas.', end);
        cleanup();
      }
    });

    test('a choice is sent at once, the controls wait for the answer, then say it is saved', async () => {
      const hass = withSettings({});
      const el = await settings(hass);
      change(choices(el)[2]);
      await drawn(el);
      assert.ok(choices(el).every((c) => c.disabled), 'disabled while it is sent');
      await tick();
      assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', manual_override_end: 'next_slot' });
      assert.ok(choices(el).every((c) => !c.disabled));
      assert.equal(text($(el, '.override-settings .saved')), 'Enregistré ✓');
    });

    // The duration: a stepped field, the same as the end of an override ("jusqu'à 01:30 ▲▼")
    const durationInput = (el) => $(el, '.override-settings input[data-override-duration]');
    const leave = (input, value) => {
      if (value !== undefined) input.value = value;
      input.dispatchEvent(new window.FocusEvent('focusout', { bubbles: true, composed: true }));
    };
    const key = (input, k) => input.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, composed: true }));
    const arrow = (el, dir) => el.shadowRoot.querySelector(`.override-settings .duration-field [data-time-step="${dir}"]`).click();

    test('the duration is a field like the end of an override: a text in hours and minutes, with two small arrows', async () => {
      const el = await settings(withSettings({ override_duration: 90 }));
      const input = durationInput(el);
      assert.ok(input.matches('.time-field input.time[type="text"][inputmode="numeric"]'));
      assert.equal(input.value, '1 h 30');
      assert.equal(input.id, 'override-duration');
      assert.equal(text($(el, '.override-settings .duration-row label[for="override-duration"]')), 'Durée');
      const buttons = [...el.shadowRoot.querySelectorAll('.override-settings .duration-field .time-step')];
      assert.deepEqual(buttons.map((b) => b.getAttribute('aria-label')), ['15 min de plus', '15 min de moins']);
      assert.equal(durationInput(await settings(withSettings({ override_duration: 120 }))).value, '2 h');
    });

    test('its small arrows move the duration by 15 minutes and send it', async () => {
      const hass = withSettings({});
      const el = await settings(hass);
      arrow(el, 1);
      await drawn(el);
      assert.equal(durationInput(el).disabled, true, 'disabled while it is sent');
      await tick();
      assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', override_duration: 135 });
      assert.equal(durationInput(el).disabled, false);
      assert.equal(text($(el, '.override-settings .duration-row .saved')), 'Enregistré ✓');
    });

    test('a duration typed, then a choice clicked: the click leaves the field, and both are saved', async () => {
      const hass = withSettings({});
      const el = await settings(hass);
      const radio = choices(el)[2];
      // The browser: the press on the choice leaves the field (sent), then the click lands on the choice
      leave(durationInput(el), '1 h 30');
      radio.click(); await settle();
      await tick(10);
      assert.deepEqual(hass.events.filter((e) => e.type === 'chauffage/settings/set'), [
        { type: 'chauffage/settings/set', override_duration: 90 },
        { type: 'chauffage/settings/set', manual_override_end: 'next_slot' },
      ]);
      assert.ok(choices(el)[2].checked);
      assert.equal(durationInput(el).value, '1 h 30');
    });

    test('its small arrows stop at 15 minutes and at 24 hours', async () => {
      for (const [minutes, dir] of [[15, -1], [1440, 1]]) {
        const hass = withSettings({ override_duration: minutes });
        const el = await settings(hass);
        const sent = hass.events.length;
        arrow(el, dir);
        await tick();
        assert.equal(hass.events.length, sent, `${minutes}`);
        assert.equal(durationInput(el).value, minutes === 15 ? '15 min' : '24 h');
        cleanup();
      }
    });

    test('the arrow keys move the duration by 15 minutes; it is sent once the field is left', async () => {
      const hass = withSettings({});
      const el = await settings(hass);
      const sent = hass.events.length;
      const input = durationInput(el);
      key(input, 'ArrowUp');
      key(input, 'ArrowUp');
      key(input, 'ArrowUp');
      key(input, 'ArrowDown');
      assert.equal(input.value, '2 h 30');
      assert.equal(hass.events.length, sent, 'nothing sent before the field is left');
      leave(input);
      await tick();
      assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', override_duration: 150 });
    });

    test('from a duration off the steps, its arrows go to the next step, as those of a time field', async () => {
      for (const [dir, sent] of [[1, 165], [-1, 150]]) {
        const hass = withSettings({ override_duration: 160 }); // 2 h 40
        const el = await settings(hass);
        assert.equal(durationInput(el).value, '2 h 40');
        arrow(el, dir);
        await tick();
        assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', override_duration: sent }, `${dir}`);
        cleanup();
      }
    });

    test('in Russian, the field reads its own units: its arrows move "2 ч", and "1 ч 30" and "45 мин" typed are read', async () => {
      const russian = { language: 'ru', time_format: 'language', number_format: 'language', first_weekday: 'language' };
      const hass = withSettings({}, { locale: russian });
      const el = await settings(hass);
      assert.equal(durationInput(el).value, '2 ч');
      arrow(el, 1);
      await tick();
      assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', override_duration: 135 });
      for (const [typed, minutes] of [['1 ч 30', 90], ['45 мин', 45], ['3ч', 180]]) {
        leave(durationInput(el), typed);
        await tick();
        assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', override_duration: minutes }, typed);
        assert.doesNotMatch(text(section(el)), /Укажите длительность/, typed);
      }
    });

    test('a duration is typed as a time is, in hours and minutes: 245, 2:45, 2h45, 2 h 45; the choices then say 2 h 45', async () => {
      for (const typed of ['245', '2:45', '2h45', '2 h 45']) {
        const hass = withSettings({});
        const el = await settings(hass);
        leave(durationInput(el), typed);
        await tick();
        assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', override_duration: 165 }, typed);
        hass.push({ ...integrationData({ weeks: WEEKS }), override_duration: 165 }); await settle();
        assert.equal(durationInput(el).value, '2 h 45', typed);
        assert.equal(label(el, 'duration'), 'Pendant 2 h 45 (par défaut)', typed);
        cleanup();
      }
      // "4" is 4 h, "12" 12 h, "0040" 40 minutes, "24" a day, "2h40" off the arrows' steps
      for (const [typed, minutes] of [['4', 240], ['12', 720], ['0040', 40], ['24', 1440], ['2h40', 160], ['45 min', 45]]) {
        const hass = withSettings({});
        leave(durationInput(await settings(hass)), typed);
        await tick();
        assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', override_duration: minutes }, typed);
        cleanup();
      }
    });

    test('Enter sends the duration typed', async () => {
      const hass = withSettings({});
      const el = await settings(hass);
      const input = durationInput(el);
      input.focus();
      input.value = '3h';
      key(input, 'Enter');
      await tick();
      assert.deepEqual(hass.events.at(-1), { type: 'chauffage/settings/set', override_duration: 180 });
    });

    test('a duration out of range or not hours and minutes is refused: the field says why and shows the duration kept', async () => {
      // "165" is no h:mm, as in a time field; "0010" is 10 minutes, "2430" more than a day
      for (const typed of ['165', '0010', '2430', '25', '2pm', 'abc']) {
        const hass = withSettings({});
        const el = await settings(hass);
        const sent = hass.events.length;
        leave(durationInput(el), typed);
        await tick();
        assert.equal(hass.events.length, sent, typed);
        assert.equal(text($(el, '.override-settings .duration-row .error')), 'Choisissez une durée de 15 min à 24 h, en heures et minutes : 2:45.', typed);
        assert.equal(durationInput(el).value, '2 h', typed);
        cleanup();
      }
    });

    test('a duration refused by the integration says why, next to the field, which shows the duration kept', async () => {
      const hass = withSettings({}, { reply: () => { throw { code: 'unauthorized', message: 'Unauthorized' }; } });
      const el = await settings(hass);
      leave(durationInput(el), '4h');
      await tick();
      assert.match(text($(el, '.override-settings .duration-row .error')), /Votre niveau d’accès ne le permet pas./);
      assert.equal(durationInput(el).value, '2 h');
    });

    test('leaving the field unchanged sends nothing', async () => {
      const hass = withSettings({});
      const el = await settings(hass);
      const sent = hass.events.length;
      leave(durationInput(el));
      await tick();
      assert.equal(hass.events.length, sent);
    });

    test('the duration is read-only for a user who is not an admin', async () => {
      const hass = withSettings({});
      hass.user = { is_admin: false };
      const el = await settings(hass);
      assert.equal(durationInput(el).disabled, true);
      assert.ok([...el.shadowRoot.querySelectorAll('.override-settings .duration-field .time-step')].every((b) => b.disabled));
    });

    test('follows the settings changed elsewhere (the options, the entities)', async () => {
      const hass = withSettings({});
      const el = await settings(hass);
      hass.push({ ...integrationData({ weeks: WEEKS }), manual_override_end: 'next_slot_within_duration', override_duration: 60 }); await settle();
      assert.deepEqual(choices(el).map((c) => c.checked), [false, true, false]);
      assert.equal($(el, '.override-settings input[data-override-duration]').value, '1 h');
    });

    test('a change refused by the integration says why', async () => {
      const hass = withSettings({}, { reply: () => { throw { code: 'unauthorized', message: 'Unauthorized' }; } });
      const el = await settings(hass);
      change(choices(el)[2]);
      await tick();
      assert.match(text($(el, '.override-settings .error')), /Votre niveau d’accès ne le permet pas./);
      assert.equal($(el, '.override-settings .saved'), null);
    });

    test('speaks English', async () => {
      const el = await settings(withSettings({}, { locale: { language: 'en' } }));
      assert.equal(text($(el, '.override-settings h3')), 'Overrides');
      assert.equal(text($(el, '.override-settings .intro')), 'A setpoint changed by hand becomes an override. Choose how long it lasts.');
      assert.equal(text($(el, '.override-settings .duration-row label')), 'Duration');
      assert.equal(label(el, 'duration'), 'For 2 h (default)');
      assert.equal(label(el, 'next_slot_within_duration'), 'For 2 h, or less if a slot starts first');
      assert.equal(label(el, 'next_slot'), 'Until the next slot');
      assert.equal(text($(el, '.override-settings .slot-note')), "A slot that starts in less than 15 min doesn't count.");
      assert.equal($(el, '.override-settings [role="radiogroup"]').getAttribute('aria-label'), 'End of overrides');
    });

    test('writes a duration the same way everywhere, in English as in French: "1 h 30", "2 h"', async () => {
      const en = await settings(withSettings({ override_duration: 90 }, { locale: { language: 'en' } }));
      assert.equal(label(en, 'duration'), 'For 1 h 30 (default)');
      assert.equal($(en, '.override-settings input[data-override-duration]').value, '1 h 30');
      cleanup();
      const fr = await settings(withSettings({ override_duration: 90 }));
      assert.equal(label(fr, 'duration'), 'Pendant 1 h 30 (par défaut)');
      assert.equal($(fr, '.override-settings input[data-override-duration]').value, '1 h 30');
    });
  });

  test('its title names Chauffage; it says the same in English', async () => {
    assert.equal(text($(await settings(setup()), '.title')), 'Réglages de Chauffage');
    cleanup();
    assert.equal(text($(await settings(setup({ locale: { language: 'en' } })), '.title')), 'Chauffage settings');
  });

  describe('its foot: the other options of Chauffage', () => {
    test('a link to the integration, alone, for an admin', async () => {
      const foot = $(await settings(setup()), '.foot');
      assert.equal(text(foot), 'Autres options de Chauffage');
      assert.equal(foot.querySelector('[data-other-options]').getAttribute('href'), '/config/integrations/integration/chauffage');
      cleanup();
      const en = $(await settings(setup({ locale: { language: 'en' } })), '.foot');
      assert.equal(text(en), 'Other Chauffage options');
    });

    test('is not there for a user who is not an admin', async () => {
      const hass = setup();
      hass.user = { is_admin: false };
      assert.equal($(await settings(hass), '.foot'), null);
    });

    test('the link closes the dialog, gives back its history entry, then opens the integration\'s page', async () => {
      window.history.replaceState(null, '', '/lovelace/0');
      const el = document.createElement('chauffage-settings-dialog');
      document.body.appendChild(el);
      el.hass = setup(); await settle();
      el.showDialog({ history: true }); await settle();
      const length = window.history.length;
      const opened = nextEvent('location-changed');
      $(el, '[data-other-options]').click(); await settle();
      assert.equal(isOpen(el), false);
      await opened;
      assert.equal(window.location.pathname, '/config/integrations/integration/chauffage');
      assert.equal(window.history.length, length, 'the dialog\'s entry was taken back, then the page pushed');
      const back = nextEvent('popstate');
      window.history.back();
      await back;
      assert.equal(window.location.pathname, '/lovelace/0', 'Back returns to the view under the dialog');
    });

    test('a page not opened yet is not opened once the dialog has left the page', async () => {
      window.history.replaceState(null, '', '/lovelace/0');
      const el = document.createElement('chauffage-settings-dialog');
      document.body.appendChild(el);
      el.hass = setup(); await settle();
      el.showDialog({ history: true }); await settle();
      const back = nextEvent('popstate');
      $(el, '[data-other-options]').click(); await settle();
      el.remove(); // the user went elsewhere before Home Assistant took back the dialog's entry
      await back;
      await tick(100);
      assert.equal(window.location.pathname, '/lovelace/0');
    });
  });

  describe('opened on top of the view, without leaving it', () => {
    // A change by hand that ends at the next slot: its end gives the reason, a link for an admin
    const OVERRIDE = { target: { temperature: 21.5 }, start: '2026-10-14T09:30:00+02:00', end: '2026-10-14T11:30:00+02:00', ends_at: 'next_slot' };
    const withOverride = (more = {}) => setup({ overrides: { 'climate.salon': OVERRIDE }, ...more });
    const moreInfo = async (hass) => {
      const el = document.createElement('chauffage-moreinfo');
      document.body.appendChild(el);
      el.entity = 'climate.salon';
      el.hass = hass;
      await settle();
      return el;
    };
    const DIALOG = 'chauffage-settings-dialog';
    const panel = async (hass, path) => {
      window.history.replaceState(null, '', `/chauffage${path}`);
      const el = document.createElement('chauffage-panel');
      document.body.appendChild(el);
      el.hass = hass;
      el.panel = hass.panels.chauffage;
      el.route = { prefix: '/chauffage', path };
      await drawn(el);
      return el;
    };

    test('from the more-info dialog: the reason of the end opens it on top; the address and the more-info stay; Back closes it only', async () => {
      window.history.replaceState(null, '', '/lovelace/0?more-info-entity-id=climate.salon');
      const hass = withOverride();
      const manager = fakeDialogManager(hass);
      const block = await moreInfo(hass);
      const before = window.location.href;
      block.shadowRoot.querySelector('.derogation [data-open-settings]').click(); await settle();
      await tick();
      assert.deepEqual(manager.shown.map((d) => d.dialogTag), [DIALOG]);
      const dialog = manager.dialog(DIALOG);
      assert.ok(isOpen(dialog));
      assert.equal(text($(dialog, '.override-settings h3')), 'Dérogations');
      assert.equal(window.location.href, before, 'no page opened: the address is the same');
      assert.ok(block.isConnected);
      manager.back(); // the browser's Back
      await tick();
      assert.equal(isOpen(dialog), false);
      assert.deepEqual(manager.open, []);
      assert.ok(block.isConnected, 'the more-info block is still there');
      assert.equal(window.location.href, before);
    });

    test("from the card's override popover: it opens on top, and the popover is still open once it is closed", async () => {
      const hass = withOverride();
      const manager = fakeDialogManager(hass);
      const card = createCard(hass, { show: ['climate.salon'] }); await settle();
      card.shadowRoot.querySelector('.override[data-climate="climate.salon"]').click(); await settle();
      card.shadowRoot.querySelector('.override-ed [data-open-settings]').click(); await settle();
      await tick();
      const dialog = manager.dialog(DIALOG);
      assert.ok(isOpen(dialog));
      // A tap and Escape in the dialog are not a tap outside the popover
      const radio = $(dialog, '[data-override-end]');
      radio.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, composed: true })); await settle();
      radio.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true })); await settle();
      assert.ok(card.shadowRoot.querySelector('.override-ed'), 'the popover stays open under the dialog');
      manager.back();
      await tick();
      assert.equal(isOpen(dialog), false);
      assert.ok(card.shadowRoot.querySelector('.override-ed'), 'the popover is still open');
    });

    test('closed by its ✕, it tells Home Assistant (dialog-closed), which takes back its history entry', async () => {
      const hass = withOverride();
      const manager = fakeDialogManager(hass);
      (await moreInfo(hass)).shadowRoot.querySelector('[data-open-settings]').click(); await settle();
      await tick();
      const dialog = manager.dialog(DIALOG);
      const closed = [];
      dialog.addEventListener('dialog-closed', (e) => closed.push(e.detail));
      $(dialog, '[data-close]').click(); await settle();
      assert.equal(isOpen(dialog), false);
      assert.deepEqual(closed, [{ dialog: DIALOG }]);
      assert.deepEqual(manager.open, []);
    });

    test('a user who is not an admin has no link to it: the reason is plain text', async () => {
      const hass = withOverride();
      hass.user = { is_admin: false };
      const block = await moreInfo(hass);
      assert.equal(block.shadowRoot.querySelector('[data-open-settings]'), null);
      assert.match(text(block.shadowRoot), /aujourd'hui, au prochain créneau · encore/);
    });

    test("the panel's ⚙ opens it on top of the current tab, for an admin", async () => {
      const hass = setup();
      const manager = fakeDialogManager(hass);
      const el = await panel(hass, '/schedules');
      const cog = $(el, '.toolbar [data-open-settings]');
      assert.equal(cog.getAttribute('aria-label'), 'Réglages de Chauffage');
      cog.click(); await settle();
      await tick();
      assert.ok(isOpen(manager.dialog(DIALOG)));
      assert.equal(window.location.pathname, '/chauffage/schedules');
      cleanup();
      const viewer = setup();
      viewer.user = { is_admin: false };
      assert.equal($(await panel(viewer, '/schedules'), '[data-open-settings]'), null);
    });

    test('/chauffage/settings, the former tab, opens the Thermostats tab and the dialog on top', async () => {
      const hass = setup();
      const manager = fakeDialogManager(hass);
      await panel(hass, '/settings');
      assert.equal(window.location.pathname, '/chauffage/thermostats');
      await tick();
      assert.deepEqual(manager.shown.map((d) => d.dialogTag), [DIALOG]);
      assert.ok(isOpen(manager.dialog(DIALOG)));
    });

    // Without the integration's data, the dialog would show the default settings, not the user's
    test('while the panel shows a notice, there is no ⚙ and /chauffage/settings opens no dialog', async () => {
      const notices = {
        'reload the page': { data: { ...integrationData({ weeks: WEEKS }), version: '99.0.0' } },
        '…': { data: null },
      };
      for (const [notice, more] of Object.entries(notices)) {
        const hass = setup(more);
        const manager = fakeDialogManager(hass);
        assert.equal($(await panel(hass, '/schedules'), '[data-open-settings]'), null, notice);
        cleanup();
        const redirected = setup(more);
        const redirectedManager = fakeDialogManager(redirected);
        await panel(redirected, '/settings');
        await tick();
        assert.deepEqual(redirectedManager.shown, [], notice);
        assert.deepEqual(manager.shown, [], notice);
        cleanup();
      }
    });

    // Its "saved" mark is taken away 3 s later: a dialog gone by then subscribed again with its
    // former Home Assistant, whose data then reached the panels of the page
    test('a dialog no longer on the page leaves the subscription alone', async () => {
      const former = setup();
      const el = await settings(former);
      el.remove();
      const subscriptions = former.subscriptions.length;
      setup({ data: null }); // the page now has another connection
      el.hass = former; await settle();
      redrawDialog(el);
      assert.equal(former.subscriptions.length, subscriptions);
    });

    describe("without Home Assistant's dialog manager", () => {
      const open = async () => {
        window.history.replaceState(null, '', '/lovelace/0');
        (await moreInfo(withOverride())).shadowRoot.querySelector('[data-open-settings]').click();
        await settle();
        return document.querySelector(DIALOG);
      };

      test("it opens by itself, the browser's dialog, with its own history entry: Back closes it", async () => {
        const dialog = await open();
        assert.ok(isOpen(dialog));
        assert.equal(dialog.shadowRoot.querySelector('.frame').localName, 'dialog');
        assert.ok(window.history.state && window.history.state[DIALOG], 'its own history entry');
        assert.equal(window.location.pathname, '/lovelace/0');
        const back = nextEvent('popstate');
        window.history.back();
        await back;
        assert.equal(isOpen(dialog), false);
        assert.equal(window.location.pathname, '/lovelace/0');
      });

      test('its ✕ closes it and takes back its history entry', async () => {
        const dialog = await open();
        assert.ok(window.history.state && window.history.state[DIALOG]);
        const back = nextEvent('popstate');
        $(dialog, '[data-close]').click(); await settle();
        assert.equal(isOpen(dialog), false);
        await back;
        assert.ok(!(window.history.state && window.history.state[DIALOG]));
      });

      test('a tap outside it closes it, and Escape too', async () => {
        let dialog = await open();
        const frame = $(dialog, '.frame');
        $(dialog, '.override-settings').click(); await settle();
        assert.ok(isOpen(dialog), 'a tap inside keeps it open');
        frame.click(); await settle(); // the backdrop: the dialog element itself
        assert.equal(isOpen(dialog), false);
        cleanup();
        dialog = await open();
        $(dialog, '.frame').dispatchEvent(new window.Event('cancel', { cancelable: true })); await settle(); // Escape
        assert.equal(isOpen(dialog), false);
      });
    });
  });

  describe("in Home Assistant's own dialog (ha-dialog), when Home Assistant has it", () => {
    // Home Assistant's dialog: `open`, reflected; `closed` once hidden. 2025.1 has Material's
    // (a `heading`), the later versions Web Awesome's (a `headerTitle`, its own ✕). Material's, once
    // open, listens to Escape on the whole document (mwc-dialog-base): every Material dialog open
    // closes on Escape, the more-info dialog under ours too
    class FakeHaDialog extends HTMLElement {
      get open() { return this.hasAttribute('open'); }
      set open(value) {
        const was = this.open;
        this.toggleAttribute('open', !!value);
        if (!('headerTitle' in FakeHaDialog.prototype)) {
          if (value && !was) {
            this._onDocKey = (e) => { if (e.key === 'Escape') this.open = false; };
            document.addEventListener('keydown', this._onDocKey);
          } else if (was && !value) document.removeEventListener('keydown', this._onDocKey);
        }
        if (was && !value) this.dispatchEvent(new CustomEvent('closed', { bubbles: true, composed: true }));
      }
    }
    const headerTitle = { configurable: true, get() { return this._title; }, set(v) { this._title = v; } };

    test('the newer ha-dialog: its header title, its own ✕; closed by it, or by Back', async () => {
      if (!customElements.get('ha-dialog')) customElements.define('ha-dialog', FakeHaDialog);
      Object.defineProperty(FakeHaDialog.prototype, 'headerTitle', headerTitle);
      const dialog = await settings(setup());
      const frame = $(dialog, '.frame');
      assert.equal(frame.localName, 'ha-dialog');
      assert.equal(frame.headerTitle, 'Réglages de Chauffage');
      assert.equal($(dialog, '[data-close]'), null, 'its own ✕');
      assert.ok(frame.querySelector('.override-settings'));
      const closed = [];
      dialog.addEventListener('dialog-closed', (e) => closed.push(e.detail));
      // A `closed` from inside it (a menu) is not its own
      frame.querySelector('.override-settings').dispatchEvent(new CustomEvent('closed', { bubbles: true })); await settle();
      assert.deepEqual(closed, []);
      // Its ✕, Escape or a tap outside: hidden and `closed`, but still `open` until told
      frame.dispatchEvent(new CustomEvent('closed', { bubbles: true, composed: true })); await settle();
      assert.deepEqual(closed, [{ dialog: 'chauffage-settings-dialog' }]);
      assert.equal(frame.open, false);
      dialog.showDialog({}); await settle();
      assert.ok(isOpen(dialog), 'opens again');
      dialog.closeDialog(); // Back
      assert.equal(isOpen(dialog), false);
      assert.equal(closed.length, 2);
    });

    test('closed then opened again during its animation: a late `closed` of the former dialog leaves the new one open', async () => {
      if (!customElements.get('ha-dialog')) customElements.define('ha-dialog', FakeHaDialog);
      Object.defineProperty(FakeHaDialog.prototype, 'headerTitle', headerTitle);
      const hass = setup();
      const dialog = await settings(hass);
      const former = $(dialog, '.frame');
      dialog.closeDialog();
      dialog.showDialog({}); await settle();
      const closed = [];
      dialog.addEventListener('dialog-closed', (e) => closed.push(e.detail));
      former.dispatchEvent(new CustomEvent('closed', { bubbles: true, composed: true })); await settle(); // its animation ends
      assert.deepEqual(closed, []);
      assert.ok(isOpen(dialog));
      // The new dialog still follows the settings
      hass.push({ ...integrationData({ weeks: WEEKS }), manual_override_end: 'next_slot' }); await settle();
      assert.ok($(dialog, '[data-override-end][value="next_slot"]').checked);
    });

    test('the Material ha-dialog (Home Assistant 2025.1): a heading with the title and a ✕', async () => {
      delete FakeHaDialog.prototype.headerTitle;
      const dialog = await settings(setup());
      const frame = $(dialog, '.frame');
      assert.equal(frame.localName, 'ha-dialog');
      assert.ok(frame.heading);
      assert.equal(frame.hideActions, true, 'no empty band of actions at its foot');
      assert.equal(text(frame.querySelector('[slot="heading"] .title')), 'Réglages de Chauffage');
      frame.querySelector('[slot="heading"] [data-close]').click(); await settle();
      assert.equal(isOpen(dialog), false);
    });

    test('the Material ha-dialog (Home Assistant 2025.1): Escape closes the settings dialog only, not the more-info dialog nor the popover under it', async () => {
      delete FakeHaDialog.prototype.headerTitle;
      const OVERRIDE = { target: { temperature: 21.5 }, start: '2026-10-14T09:30:00+02:00', end: '2026-10-14T11:30:00+02:00', ends_at: 'next_slot' };
      const hass = setup({ overrides: { 'climate.salon': OVERRIDE } });
      const manager = fakeDialogManager(hass);
      // The more-info dialog, a Material dialog open under ours
      const moreInfo = document.body.appendChild(document.createElement('ha-dialog'));
      moreInfo.open = true;
      const card = createCard(hass, { show: ['climate.salon'] }); await settle();
      card.shadowRoot.querySelector('.override[data-climate="climate.salon"]').click(); await settle();
      card.shadowRoot.querySelector('.override-ed [data-open-settings]').click(); await settle();
      await tick();
      const dialog = manager.dialog('chauffage-settings-dialog');
      assert.ok(isOpen(dialog));
      const closed = [];
      dialog.addEventListener('dialog-closed', (e) => closed.push(e.detail));
      // Escape, the focus on the page
      document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true })); await settle();
      assert.equal(isOpen(dialog), false);
      assert.deepEqual(closed, [{ dialog: 'chauffage-settings-dialog' }]);
      assert.ok(moreInfo.open, 'the more-info dialog stays open');
      assert.ok(card.shadowRoot.querySelector('.override-ed'), 'the popover stays open');
      // Escape, the focus in the dialog opened again
      card.shadowRoot.querySelector('.override-ed [data-open-settings]').click(); await settle();
      await tick();
      assert.ok(isOpen(dialog));
      $(dialog, '[data-override-end]').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true })); await settle();
      assert.equal(isOpen(dialog), false);
      assert.ok(moreInfo.open, 'the more-info dialog stays open');
      assert.ok(card.shadowRoot.querySelector('.override-ed'), 'the popover stays open');
      // Closed, the settings dialog leaves Escape to the dialogs under it
      document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true })); await settle();
      assert.equal(moreInfo.open, false);
    });
  });
});

describe('the settings dialog off the page', () => {
  afterEach(() => cleanup());

  test('opened again while off the page, it shows once Home Assistant puts it back', async () => {
    const el = document.createElement('chauffage-settings-dialog');
    document.body.appendChild(el);
    el.hass = setup();
    el.showDialog({});
    await settle();
    el.closeDialog();
    await settle();
    el.remove();
    el.showDialog({});
    await settle();
    document.body.appendChild(el);
    await settle();
    assert.ok($(el, '.frame[open]'));
  });
});
