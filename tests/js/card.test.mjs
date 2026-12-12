// Behavior of the custom:chauffage-programme-card card.
import { fakeHass, integrationData, createCard, cleanup, ChauffageProgrammeCard, PRESETS, WEEKDAY, WEEKEND, typeTime, pressKey } from './helpers.mjs';
import { cutSlot } from './driver.mjs';
import { test, describe, afterEach, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { $, $$, act, control, copyDay, day, doubleTap, escape, openMenu, openOverride, openSlot, save, selected, settle, text, unsaved } from './driver.mjs';
import { activeSchedule, openSchedules, openThermostatsMenu, rowOf, schedules, scheduleShown, showAll, showSchedule, shown, thermostats, tickThermostat } from './driver.mjs';

afterEach(() => cleanup());

describe('configuration and loading', () => {
  test('the thermostat list is required', async () => {
    const card = new ChauffageProgrammeCard();
    assert.throws(() => card.setConfig({}), /thermostats/); await settle();
  });

  test('schedules saved in HA are loaded', async () => {
    const card = createCard(fakeHass()); await settle();
    assert.deepEqual(day(card, 'climate.salon', 0), WEEKDAY);
  });

  test('a thermostat without a schedule starts in eco all week', async () => {
    const card = createCard(fakeHass()); await settle();
    assert.deepEqual(day(card, 'climate.bureau', 3), ['00:00 eco']);
  });

  test('the tab opened by default is the active schedule', async () => {
    const card = createCard(fakeHass({ schedule: 'Absent' })); await settle();
    assert.equal(scheduleShown(card), 'away');
  });

  test('a redraw keeps the same ha-card: a new one has no height until it renders, and the page scrolled back to the top', async () => {
    const card = createCard(fakeHass()); await settle();
    const haCard = card.shadowRoot.querySelector('ha-card');
    openMenu(card, 'climate.salon', 0); await settle(); // a redraw, as most clicks
    card.shadowRoot.querySelector('[data-act="group-days"]').click(); await settle(); // another redraw
    assert.equal(card.shadowRoot.querySelector('ha-card'), haCard);
    assert.equal(card.shadowRoot.querySelectorAll('ha-card').length, 1);
  });

  test('a thermostat listed twice is shown once (#39)', async () => {
    const card = createCard(fakeHass(), { thermostats: ['climate.salon', 'climate.bureau', { entity: 'climate.salon', name: 'Séjour' }] }); await settle();
    assert.deepEqual(await thermostats(card), ['climate.salon', 'climate.bureau']);
  });
});

describe('today', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-16T10:00:00+02:00') })); // a Friday
  afterEach(() => mock.timers.reset());

  test('today stands out among the days and thermostats: its whole row is tinted, with a border on each side, thicker on the left', async () => {
    const card = createCard(fakeHass()); await settle();
    const today = card.shadowRoot.querySelectorAll('.dgroup.today');
    assert.equal(today.length, 1);
    assert.equal(today[0].querySelector('.day').textContent, 'Lun–Ven'); // Friday, in the row of its days
    assert.equal(today[0].querySelectorAll('.bar').length, 2); // every thermostat of the day
    const row = card.shadowRoot.querySelector('style').textContent.match(/\.dgroup\.today \{([^}]*)\}/);
    assert.ok(row);
    assert.match(row[1], /border:1px solid var\(--primary-color\)/);
    assert.match(row[1], /border-left-width:4px/);
    assert.match(row[1], /border-top-width:0/);
    assert.match(row[1], /border-bottom-width:0/);
    assert.match(row[1], /background:color-mix\(in srgb, var\(--primary-color\)/);
  });

  test('the current time is one line across all the thermostats of today, whatever their number', async () => {
    const card = createCard(fakeHass()); await settle();
    const today = card.shadowRoot.querySelector('.dgroup.today');
    assert.equal(today.querySelectorAll('.bar .now').length, 2);
    assert.equal(card.shadowRoot.querySelectorAll('.now').length, 2); // today only
    // Each line reaches the next bar, even when the bars are thinner than their row (3 thermostats
    // or more: 24 px bars in 28 px rows, 5 px apart)
    const css = card.shadowRoot.querySelector('style').textContent;
    const reach = (side, edge) => Number(css.match(new RegExp(`\\.sub:not\\(:${side}-child\\) \\.now \\{[^}]*${edge}:-(\\d+)px`))[1]);
    assert.ok(reach('first', 'top') + 3 >= 2 + 5 + 2);
    assert.ok(reach('last', 'bottom') + 3 >= 2 + 5 + 2);
  });

  test('the names of the days and of the thermostats are aligned against their bars', async () => {
    const card = createCard(fakeHass()); await settle();
    const css = card.shadowRoot.querySelector('style').textContent;
    assert.match(css, /\.day \{[^}]*text-align:right/);
    assert.match(css, /\.name \{[^}]*text-align:right/);
  });

  test('the column of the thermostat names is as wide as the longest name shown, up to a maximum', async () => {
    const card = createCard(fakeHass()); await settle();
    // Every cell of the column (and the scale above it) holds the names shown, invisible: each row
    // sizes its column on the longest one, so all rows have the same column
    const cells = [...card.shadowRoot.querySelectorAll('.scale .name, .sub .name')];
    assert.equal(cells.length, 1 + 2 * 2); // Mon–Fri and Sat–Sun
    for (const cell of cells) {
      const sizer = cell.querySelector('.sizer');
      assert.equal(sizer.getAttribute('aria-hidden'), 'true');
      assert.deepEqual([...sizer.children].map((s) => s.textContent), ['Salon', 'Bureau']);
    }
    const css = card.shadowRoot.querySelector('style').textContent;
    assert.match(css, /\.multi \.sub \{ grid-template-columns:fit-content\(100px\) 1fr 28px; \}/);
    assert.match(css, /\.multi \.scale \{ grid-template-columns:var\(--day-w\) fit-content\(100px\) 1fr 28px; \}/);
  });

  test('the current time line has a triangle at each end, like a playhead, in the text color with a light shadow', async () => {
    const card = createCard(fakeHass()); await settle();
    const css = card.shadowRoot.querySelector('style').textContent;
    const line = css.match(/\n {2}\.now \{([^}]*)\}/)[1];
    // Not the accent color: orange by default, like the default Confort preset
    assert.match(line, /color:var\(--primary-text-color\)/);
    assert.match(line, /filter:drop-shadow\(/);
    assert.match(css, /\.sub:first-child \.now::before \{[^}]*border-top:\d+px solid/); // pointing down
    assert.match(css, /\.sub:last-child \.now::after \{[^}]*border-bottom:\d+px solid/); // pointing up
  });
});

describe('activating a schedule', () => {
  const bar = (card) => card.shadowRoot.querySelector('.schedule-bar');

  test('no activate button while viewing the active schedule', async () => {
    const card = createCard(fakeHass({ schedule: 'Normal' })); await settle();
    assert.equal(bar(card), null);
  });

  test('viewing another schedule offers to activate it', async () => {
    const card = createCard(fakeHass({ schedule: 'Normal' })); await settle();
    await showSchedule(card, 'away');
    assert.match(bar(card).textContent, /Planning actif : Normal/);
    assert.match(bar(card).textContent, /Activer « Absent »/);
  });

  test('the active schedule\'s name shows the active schedule\'s weeks, not an entity', async () => {
    const card = createCard(fakeHass({ schedule: 'Normal' })); await settle();
    await showSchedule(card, 'away');
    assert.equal(bar(card).querySelector('[data-more-info]'), null);
    bar(card).querySelector('[data-show-schedule="normal"]').click(); await settle();
    assert.equal(scheduleShown(card), 'normal');
  });

  test('the button activates the schedule in the integration', async () => {
    const hass = fakeHass({ schedule: 'Normal' });
    const card = createCard(hass); await settle();
    await showSchedule(card, 'holiday');
    act(card, 'activate-schedule'); await settle();
    await settle();
    assert.deepEqual(hass.events, [{ type: 'chauffage/schedule/activate', schedule: 'holiday' }]);
  });

  test('once the integration reports the new active schedule, the button disappears', async () => {
    const hass = fakeHass({ schedule: 'Normal' });
    const card = createCard(hass); await settle();
    await showSchedule(card, 'away');
    hass.push(integrationData({ schedule: 'Absent' })); await settle();
    assert.equal(bar(card), null);
  });

  test('the active-schedule marker follows a schedule activated elsewhere (automation…)', async () => {
    const hass = fakeHass({ schedule: 'Normal' });
    const card = createCard(hass); await settle();
    hass.push(integrationData({ schedule: 'Vacances' })); await settle();
    assert.equal(await activeSchedule(card), 'holiday');
  });
});

describe('the schedule menu', () => {
  const button = (card) => $(card, '[data-act="schedule-menu"]');

  test('its button names the schedule shown, with a green dot when the schedule is active', async () => {
    const card = createCard(fakeHass({ schedule: 'Normal' })); await settle();
    assert.equal(text(button(card)), 'Normal ▾');
    assert.ok($(card, '[data-act="schedule-menu"] .dot:not(.off)'));
    await showSchedule(card, 'away');
    assert.equal(text(button(card)), 'Absent ▾');
    assert.ok($(card, '[data-act="schedule-menu"] .dot.off'), 'a hollow dot: not the active schedule');
  });

  test('it lists every schedule: the active one marked, the one shown ticked', async () => {
    const card = createCard(fakeHass({ schedule: 'Normal' })); await settle();
    await showSchedule(card, 'away');
    assert.deepEqual((await schedules(card)).map(({ id, active, shown: on }) => [id, active, on]),
      [['normal', true, false], ['away', false, true], ['holiday', false, false]]);
  });

  test('picking a schedule shows its week, and closes the menu', async () => {
    const card = createCard(fakeHass({ schedule: 'Normal' })); await settle();
    await showSchedule(card, 'holiday');
    assert.equal(scheduleShown(card), 'holiday');
    assert.equal($(card, '.sched-menu'), null);
  });

  test('with access to the schedules, it offers what the ⋮ of the schedule offered, then a new schedule', async () => {
    const card = createCard(fakeHass({ schedule: 'Normal' })); await settle();
    await openSchedules(card);
    for (const act of ['schedule-rename-open', 'schedule-move', 'schedule-delete', 'schedule-new']) assert.ok($(card, `.sched-menu [data-act="${act}"]`), act);
  });

  test('a tap outside closes it, and Escape too', async () => {
    const card = createCard(fakeHass()); await settle();
    await openSchedules(card);
    $(card, '.bar').click(); await settle();
    assert.equal($(card, '.sched-menu'), null);
    await openSchedules(card);
    escape(); await settle();
    assert.equal($(card, '.sched-menu'), null);
  });
});

describe('the header', () => {
  test('the history is an icon on the right, pressed while it shows', async () => {
    const hass = fakeHass({ reply: (msg) => (msg.type === 'chauffage/history' ? {} : null) });
    const card = createCard(hass); await settle();
    const history = control(card, 'history');
    assert.equal(history.getAttribute('aria-pressed'), 'false');
    assert.ok(history.getAttribute('aria-label'));
    act(card, 'history'); await settle();
    assert.equal(control(card, 'history').getAttribute('aria-pressed'), 'true');
  });

  test('one row of controls: the schedule, the thermostats, Week or Day, Group days, then the icons', async () => {
    const card = createCard(fakeHass()); await settle();
    const head = $(card, '.week-head');
    assert.deepEqual([...head.children].map((el) => el.dataset.act || el.className),
      ['schedule-menu', 'thermostats-menu', 'views', 'group-days', 'head-icons push']);
    // The icons wrap together, on the right
    assert.deepEqual([...$(card, '.head-icons').children].map((el) => el.dataset.act || el.className), ['history', 'panel-open']);
  });
});

describe('editing a day', () => {
  test('a cut makes a piece like its slot, selected', async () => {
    const card = createCard(fakeHass()); await settle();
    await doubleTap(card, 'climate.bureau', 12 * 60, 0);
    assert.deepEqual(day(card, 'climate.bureau', 0), ['00:00 eco', '12:00 eco']);
    assert.deepEqual(selected(card), { climate: 'climate.bureau', day: 0, idx: 1 });
    assert.equal(unsaved(card), true);
  });

  test('a cut never moves the next slot', async () => {
    const card = createCard(fakeHass()); await settle();
    await doubleTap(card, 'climate.salon', 12 * 60, 0); // in 08:30 eco, before 17:30 comfort
    assert.deepEqual(day(card, 'climate.salon', 0),
      ['00:00 eco', '06:30 comfort', '08:30 eco', '12:00 eco', '17:30 comfort', '22:30 eco']);
  });

  test('a cut a step before the next slot is made', async () => {
    const card = createCard(fakeHass()); await settle();
    await doubleTap(card, 'climate.salon', 17 * 60 + 15, 0); // 15 min before 17:30 comfort
    assert.deepEqual(day(card, 'climate.salon', 0).slice(2, 5), ['08:30 eco', '17:15 eco', '17:30 comfort']);
  });

  test('a cut too close to an existing slot is refused', async () => {
    const card = createCard(fakeHass()); await settle();
    await doubleTap(card, 'climate.salon', 6 * 60 + 35, 0); // 5 min after 06:30
    assert.deepEqual(day(card, 'climate.salon', 0), WEEKDAY);
  });

  test('moving a time cannot overlap the neighboring slot', async () => {
    const card = createCard(fakeHass()); await settle();
    await openSlot(card, 'climate.salon', 1, 0); // 06:30 → 08:30 comfort
    typeTime($(card, '.editor input.time[data-edge="start"]'), '09:00'); await settle();
    assert.deepEqual(day(card, 'climate.salon', 0).slice(0, 3), ['00:00 eco', '08:15 comfort', '08:30 eco']);
  });

  test('a slot set to the preset of its neighbors stays a slot, once its popover is closed too', async () => {
    const card = createCard(fakeHass()); await settle();
    await openSlot(card, 'climate.salon', 1, 0);
    act(card, 'preset', { preset: 'eco' }); await settle();
    assert.deepEqual(day(card, 'climate.salon', 0), ['00:00 eco', '06:30 eco', '08:30 eco', '17:30 comfort', '22:30 eco']);
    act(card, 'close'); await settle();
    assert.deepEqual(day(card, 'climate.salon', 0), ['00:00 eco', '06:30 eco', '08:30 eco', '17:30 comfort', '22:30 eco']);
  });
});

describe('copy / paste', () => {
  test('copying to Mon–Fri leaves the weekend untouched', async () => {
    const card = createCard(fakeHass()); await settle();
    await cutSlot(card, 'climate.salon', 0, 12 * 60); // modified Monday: 12:00 comfort
    const monday = day(card, 'climate.salon', 0);
    await copyDay(card, 'climate.salon', 0, 'weekdays');
    for (let d = 1; d < 5; d++) assert.deepEqual(day(card, 'climate.salon', d), monday);
    assert.deepEqual(day(card, 'climate.salon', 5), WEEKEND);
    assert.deepEqual(day(card, 'climate.salon', 6), WEEKEND);
  });

  test('copying to the other displayed thermostats (same day)', async () => {
    const card = createCard(fakeHass(), { group_days: false }); await settle();
    await copyDay(card, 'climate.salon', 2, 'others');
    assert.deepEqual(day(card, 'climate.bureau', 2), WEEKDAY);
    assert.deepEqual(day(card, 'climate.bureau', 3), ['00:00 eco']);
  });

  test('pasting a copied day into another schedule and another thermostat', async () => {
    const card = createCard(fakeHass()); await settle();
    await copyDay(card, 'climate.salon', 0);
    await showSchedule(card, 'away');
    const row = rowOf(card, 'climate.bureau', 1);
    openMenu(card, 'climate.bureau', row); await settle();
    act(card, 'paste-day', { climate: 'climate.bureau', day: row }); await settle();
    assert.deepEqual(day(card, 'climate.bureau', 1, 'away'), WEEKDAY);
  });

  test('the clipboard survives a page reload', async () => {
    const first = createCard(fakeHass()); await settle();
    await copyDay(first, 'climate.salon', 0);
    const clip = localStorage.getItem('chauffage-programme-card:clip');
    cleanup();
    localStorage.setItem('chauffage-programme-card:clip', clip);
    const other = createCard(fakeHass()); await settle();
    openMenu(other, 'climate.bureau', 0); await settle();
    // The item Paste names the day copied
    assert.equal(control(other, 'paste-day', { climate: 'climate.bureau', day: 0 }).querySelector('small').textContent, 'Salon · Lun–Ven (Normal)'); // the days of its row
  });
});

describe('saving', () => {
  test('Save sends every schedule to HA and clears the "modified" state', async () => {
    const hass = fakeHass();
    const card = createCard(hass); await settle();
    await cutSlot(card, 'climate.bureau', 0, 12 * 60);
    await save(card);

    const [msg] = hass.events;
    assert.equal(msg.type, 'chauffage/weeks/save');
    assert.deepEqual(msg.weeks['climate.bureau'].normal[0], [['00:00', 'eco'], ['12:00', 'comfort']]);
    assert.equal(msg.weeks['climate.salon'], undefined, 'not changed: not sent');
    assert.equal(unsaved(card), false);
  });

  test('Cancel goes back to the saved schedules', async () => {
    const card = createCard(fakeHass()); await settle();
    await cutSlot(card, 'climate.salon', 0, 12 * 60);
    act(card, 'cancel'); await settle();
    assert.deepEqual(day(card, 'climate.salon', 0), WEEKDAY);
  });
});

describe('choosing the displayed thermostats', () => {
  const item = (card, climate) => $(card, `[data-act="show-thermostat"][data-climate="${climate}"]`);
  const ticked = (card) => $$(card, '.thermo-menu [role="menuitemcheckbox"][aria-checked="true"]').map((el) => el.dataset.climate || 'all');
  const button = (card) => text($(card, '[data-act="thermostats-menu"]'));
  const three = () => {
    const hass = fakeHass();
    hass.states['climate.cuisine'] = { state: 'heat', attributes: { friendly_name: 'Cuisine', current_temperature: 19 }, last_updated: '1' };
    return createCard(hass, { thermostats: ['climate.salon', 'climate.bureau', 'climate.cuisine'] });
  };

  test('the thermostats menu lists every thermostat, ticked when it is shown', async () => {
    const card = createCard(fakeHass(), { show: ['climate.bureau'] }); await settle();
    assert.equal($(card, '.thermo-menu'), null);
    await openThermostatsMenu(card);
    assert.equal($(card, '[data-act="thermostats-menu"]').getAttribute('aria-expanded'), 'true');
    assert.deepEqual($$(card, '[data-act="show-thermostat"]').map((el) => el.dataset.climate), ['climate.salon', 'climate.bureau']);
    assert.deepEqual(ticked(card), ['climate.bureau']);
  });

  test('a tick adds a thermostat, another tick removes it, and the menu stays open', async () => {
    const card = createCard(fakeHass(), { show: ['climate.salon'] }); await settle();
    await tickThermostat(card, 'climate.bureau');
    assert.deepEqual(shown(card), ['climate.salon', 'climate.bureau']);
    assert.ok($(card, '.thermo-menu'));
    await tickThermostat(card, 'climate.salon');
    assert.deepEqual(shown(card), ['climate.bureau']);
    assert.deepEqual(ticked(card), ['climate.bureau']);
  });

  test('the last thermostat shown cannot be unticked: the card never shows an empty week', async () => {
    const card = createCard(fakeHass(), { show: ['climate.salon'] }); await settle();
    await openThermostatsMenu(card);
    assert.ok(item(card, 'climate.salon').disabled);
    await tickThermostat(card, 'climate.salon');
    assert.deepEqual(shown(card), ['climate.salon']);
  });

  test('All shows every thermostat', async () => {
    const card = createCard(fakeHass(), { show: ['climate.bureau'] }); await settle();
    await showAll(card);
    assert.deepEqual(shown(card), ['climate.salon', 'climate.bureau']);
    assert.deepEqual(ticked(card), ['all', 'climate.salon', 'climate.bureau']);
  });

  test('the button says which thermostats are shown: all, one by its name, or how many', async () => {
    const card = three(); await settle();
    assert.equal(button(card), 'Thermostats · Tous (3) ▾');
    await tickThermostat(card, 'climate.cuisine');
    assert.equal(button(card), 'Thermostats · 2 sur 3 ▾');
    await tickThermostat(card, 'climate.salon');
    assert.equal(button(card), 'Thermostats · Bureau ▾');
  });

  test('a tap outside the menu closes it, and Escape too', async () => {
    const card = createCard(fakeHass()); await settle();
    await openThermostatsMenu(card);
    $(card, '.bar').click(); await settle();
    assert.equal($(card, '.thermo-menu'), null);
    await openThermostatsMenu(card);
    escape(); await settle();
    assert.equal($(card, '.thermo-menu'), null);
    await openThermostatsMenu(card);
    act(card, 'thermostats-menu'); await settle(); // its button again
    assert.equal($(card, '.thermo-menu'), null);
  });

  test('a thermostat\'s row names it, with a mark when it has a temporary setpoint (#39)', async () => {
    const override = { target: { preset_mode: 'boost' }, preset: 'boost', start: new Date(Date.now() - 600000).toISOString(), end: new Date(Date.now() + 3600000).toISOString() };
    const card = createCard(fakeHass({ overrides: { 'climate.bureau': override } })); await settle();
    await openThermostatsMenu(card);
    assert.equal(text(item(card, 'climate.salon')), 'Salon'); // no temperature nor preset: the "Now" view says it
    assert.equal(text(item(card, 'climate.bureau')), 'Bureau ⏱');
  });

  test('"Copy the week of" follows the last thermostat ticked, else the first one shown', async () => {
    const card = three(); await settle();
    assert.match(text(control(card, 'copyweek-menu')), /Salon/);
    await tickThermostat(card, 'climate.salon');
    await tickThermostat(card, 'climate.bureau');
    await tickThermostat(card, 'climate.salon');
    assert.match(text(control(card, 'copyweek-menu')), /Salon/);
    await tickThermostat(card, 'climate.salon');
    assert.match(text(control(card, 'copyweek-menu')), /Cuisine/);
  });
});

describe('names of the thermostats', () => {
  const chip = async (card, climate) => {
    await openThermostatsMenu(card);
    return text($(card, `[data-act="show-thermostat"][data-climate="${climate}"] .tm-name`));
  };
  // Like HA from 2025.10: the name of the card's config (text, or pieces such as the area) made
  // into the name shown, as the Tile card does
  const withNames = (hass) => Object.assign(hass, {
    formatEntityName: (st, name) => {
      if (typeof name === 'string') return name;
      if (Array.isArray(name)) return name.map((p) => (p.type === 'area' ? 'Rez-de-chaussée' : st.attributes.friendly_name)).join(' ');
      return st.attributes.friendly_name;
    },
  });

  test('a thermostat is shown with its own name, or the name given in the card', async () => {
    const card = createCard(fakeHass(), { thermostats: [{ entity: 'climate.salon', name: 'Séjour' }, 'climate.bureau'] }); await settle();
    assert.equal(await chip(card, 'climate.salon'), 'Séjour');
    assert.equal(await chip(card, 'climate.bureau'), 'Bureau');
  });

  test('a name made of pieces (area, device, entity) is shown as Home Assistant makes it', async () => {
    const card = createCard(withNames(fakeHass()), { thermostats: [{ entity: 'climate.salon', name: [{ type: 'area' }, { type: 'entity' }] }, 'climate.bureau'] }); await settle();
    assert.equal(await chip(card, 'climate.salon'), 'Rez-de-chaussée Salon');
    assert.equal(await chip(card, 'climate.bureau'), 'Bureau');
  });

  test('before Home Assistant 2025.10, a name made of pieces shows the thermostat\'s own name', async () => {
    const card = createCard(fakeHass(), { thermostats: [{ entity: 'climate.salon', name: [{ type: 'area' }, { type: 'entity' }] }, 'climate.bureau'] }); await settle();
    assert.equal(await chip(card, 'climate.salon'), 'Salon');
  });
});

describe('thermostat more-info dialog', () => {
  let received;
  const intercept = (e) => { received = e.detail.entityId; e.stopPropagation(); };
  beforeEach(() => { received = null; document.addEventListener('hass-more-info', intercept); });
  afterEach(() => document.removeEventListener('hass-more-info', intercept));

  test('the ↗ of a thermostat in the thermostats menu opens it without changing the selection', async () => {
    const card = createCard(fakeHass()); await settle();
    await openThermostatsMenu(card);
    $(card, '.thermo-menu [data-more-info="climate.bureau"]').click(); await settle();
    assert.equal(received, 'climate.bureau');
    assert.deepEqual(shown(card), ['climate.salon', 'climate.bureau']);
    assert.equal($(card, '.thermo-menu'), null, 'the menu closes under the dialog');
  });

  test('the name in a paused notice opens the thermostat (#39)', async () => {
    const card = createCard(fakeHass({ paused: ['climate.salon'] })); await settle();
    card.shadowRoot.querySelector('.paused-note [data-more-info="climate.salon"]').click(); await settle();
    assert.equal(received, 'climate.salon');
  });

  test('the row name opens the thermostat', async () => {
    const card = createCard(fakeHass()); await settle();
    card.shadowRoot.querySelector('.name [data-more-info="climate.salon"]').click(); await settle();
    assert.equal(received, 'climate.salon');
  });
});

describe('overrides from the card', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-12T10:00:00+02:00') }));
  afterEach(() => mock.timers.reset());

  const override = { target: { temperature: 21.5 }, start: '2026-10-12T09:30:00+02:00', end: '2026-10-12T11:30:00+02:00' };

  test('the override is shown on today’s row, in the active schedule tab', async () => {
    const card = createCard(fakeHass({ overrides: { 'climate.salon': override } })); await settle();
    const zone = card.shadowRoot.querySelector('.override[data-climate="climate.salon"]');
    assert.ok(zone);
    assert.equal(zone.dataset.day, '0');
  });

  test('an override that has ended is no longer shown, before the integration removes it', async () => {
    const ended = { ...override, end: '2026-10-12T09:59:00+02:00' };
    const card = createCard(fakeHass({ overrides: { 'climate.salon': ended } })); await settle();
    assert.equal(card.shadowRoot.querySelector('.override'), null);
  });

  test('shortening before now is clamped to now + 15 min', async () => {
    const hass = fakeHass({ overrides: { 'climate.salon': override } });
    const card = createCard(hass); await settle();
    await openOverride(card, 'climate.salon');
    // The end moved from 11:30 to 09:00 with ↓ on its minutes, before now
    const end = $(card, '.override-ed input.time[data-override-end]');
    end.focus();
    end.setSelectionRange(end.value.length, end.value.length);
    for (let i = 0; i < 10; i++) pressKey(end, 'ArrowDown'); await settle();
    assert.equal(end.value, '09:00');
    end.blur();
    assert.equal(new Date(hass.events.at(-1).override.end).toISOString(), '2026-10-12T08:15:00.000Z');
  });

  test('"Reprendre le planning" removes the override', async () => {
    const hass = fakeHass({ overrides: { 'climate.salon': override } });
    const card = createCard(hass); await settle();
    await openOverride(card, 'climate.salon');
    act(card, 'override-del'); await settle();
    assert.deepEqual(hass.events.at(-1), { type: 'chauffage/override/set', entity_id: 'climate.salon', override: null });
  });
});

describe('simple mode options', () => {
  test('prevent_schedule_and_preset_changes: the slot popover has no link to the presets, days still copy within the schedule', async () => {
    const hass = fakeHass();
    const plain = createCard(hass); await settle();
    await openSlot(plain, 'climate.salon', 1, 0);
    assert.ok(plain.shadowRoot.querySelector('.setpoint-edit'), 'the link is there without the option, for an admin');
    cleanup();
    const card = createCard(hass, { prevent_schedule_and_preset_changes: true }); await settle();
    await openSlot(card, 'climate.salon', 1, 0);
    assert.equal(card.shadowRoot.querySelector('.setpoint-edit'), null);
    openMenu(card, 'climate.salon', 0); await settle();
    assert.ok(control(card, 'copy-day', { climate: 'climate.salon', day: 0 }));
    assert.ok(control(card, 'fill-weekdays', { climate: 'climate.salon', day: 0 }));
  });

  test('always_show_all shows all thermostats without the thermostats menu, while keeping other controls', async () => {
    localStorage.setItem('chauffage-programme-card:shown', JSON.stringify(['climate.salon']));
    const card = createCard(fakeHass(), { always_show_all: true }); await settle();
    assert.ok(card.shadowRoot.querySelector('.bar[data-climate="climate.salon"]'));
    assert.ok(card.shadowRoot.querySelector('.bar[data-climate="climate.bureau"]'));
    assert.equal(control(card, 'thermostats-menu'), null);
    assert.ok(card.shadowRoot.querySelector('.name [data-more-info]'));
    assert.ok(control(card, 'group-days'));
    assert.ok(control(card, 'history'));
    assert.ok(control(card, 'copyweek-menu'));
  });

  test('prevent_schedule_and_preset_changes hides panel/presets/copy-to and schedule management, while keeping Activate bar', async () => {
    const hass = fakeHass();
    const card = createCard(hass, { prevent_schedule_and_preset_changes: true }); await settle();
    assert.ok(control(card, 'thermostats-menu'));
    assert.ok(control(card, 'group-days'));
    assert.ok(control(card, 'history'));
    assert.equal(card.shadowRoot.querySelector('.panel-open'), null);
    assert.equal(card.shadowRoot.querySelector('.settings-link'), null);
    assert.equal(control(card, 'copyweek-menu'), null);

    await openSchedules(card);
    assert.ok(card.shadowRoot.querySelector('.sched-menu [data-schedule="away"]'));
    assert.equal(card.shadowRoot.querySelector('.sched-menu [data-act="schedule-rename-open"]'), null);
    assert.equal(card.shadowRoot.querySelector('.sched-menu [data-act="schedule-new"]'), null);

    await showSchedule(card, 'away');
    assert.equal(hass.events.filter((e) => e.type === 'chauffage/schedule/activate').length, 0);
    assert.ok(control(card, 'activate-schedule'));
  });
});
