// The Day view of the schedule card (#181): one day for every thermostat shown, the days of the
// week as chips in the header, and the shortcuts of the thermostats menu.
import { afterEach, beforeEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanup, createCard, fakeHass, WEEKDAY, WEEKEND } from './helpers.mjs';
import {
  $, $$, act, control, copyDay, cutSlot, day, dayChips, daysShown, openMenu, openThermostatsMenu, pasteDay, pickDay,
  redraw, settle, showAll, showOnly, showSchedule, showView, shown, text, tickThermostat, view, wholeWeek,
} from './driver.mjs';

// Friday 16 October 2026, 10:00 (Paris)
const FRIDAY = new Date('2026-10-16T10:00:00+02:00');
const [MON, WED, FRI, SAT, SUN] = [0, 2, 4, 5, 6];
const user = (prefs) => ({ language: 'en', time_format: 'language', number_format: 'language', first_weekday: 'language', ...prefs });
const dayLabel = (card) => text($(card, '.dgroup .day'));

beforeEach(() => mock.timers.enable({ apis: ['Date'], now: FRIDAY }));
afterEach(() => { mock.timers.reset(); cleanup(); });

describe('the Week and Day views', () => {
  test('the card opens on the Week view; Day shows today for every thermostat shown, in one row named after its day, without "today"', async () => {
    const card = createCard(fakeHass()); await settle();
    assert.equal(view(card), 'week');
    assert.deepEqual(dayChips(card), [], 'the days of the week show in the Day view only');
    await showView(card, 'day');
    assert.equal(view(card), 'day');
    assert.deepEqual(daysShown(card), [FRI]);
    assert.equal(dayLabel(card), 'Ven');
    // No "today" under the name: the dot of today's chip says it, and the column stays narrow
    assert.equal($(card, '.days').style.getPropertyValue('--day-w'), '36px');
    assert.deepEqual($$(card, '.bar').map((bar) => [bar.dataset.climate, bar.dataset.day]), [['climate.salon', '4'], ['climate.bureau', '4']]);
    await showView(card, 'week');
    assert.deepEqual(daysShown(card), [MON, SAT]); // Mon–Fri, Sat–Sun
  });

  test('Group days shows in the Week view only', async () => {
    const card = createCard(fakeHass()); await settle();
    assert.ok(control(card, 'group-days'));
    await showView(card, 'day');
    assert.equal(control(card, 'group-days'), null);
  });

  test('the view is kept on the device, not the day: the Day view opens on today', async () => {
    const card = createCard(fakeHass()); await settle();
    await showView(card, 'day');
    await pickDay(card, MON);
    const other = createCard(fakeHass()); await settle();
    assert.equal(view(other), 'day');
    assert.deepEqual(daysShown(other), [FRI]);
  });

  test('a week of a thermostat\'s page keeps the Week view, without a header', async () => {
    const card = createCard(fakeHass()); await settle();
    await showView(card, 'day');
    const sheet = createCard(fakeHass(), { sheet: 'thermostat', show: ['climate.salon'] }); await settle();
    assert.equal(control(sheet, 'view', { view: 'day' }), null);
    assert.equal(daysShown(sheet).length, 2);
  });

  test('a schedule\'s page in the panel has the Week / Day switch too', async () => {
    const card = createCard(fakeHass(), { sheet: 'schedule', schedule: 'away' }); await settle();
    await showView(card, 'day');
    assert.deepEqual(daysShown(card), [FRI]);
  });
});

describe('the days of the week in the Day view', () => {
  test('a chip per day, from the first day of the week, named in short with the full name as title', async () => {
    const card = createCard(fakeHass()); await settle();
    await showView(card, 'day');
    const chips = dayChips(card);
    assert.deepEqual(chips.map((c) => c.text), ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']);
    assert.deepEqual(chips.map((c) => c.letter), ['L', 'M', 'M', 'J', 'V', 'S', 'D']);
    assert.equal(chips[FRI].title, 'Vendredi');
    assert.equal($$(card, '[data-act="pick-day"]')[FRI].getAttribute('aria-label'), 'Vendredi');
    assert.deepEqual(chips.filter((c) => c.picked).map((c) => c.day), [FRI]);
  });

  test('a week starting on Sunday starts the chips on Sunday, on a 12-hour clock too', async () => {
    const card = createCard(fakeHass({ locale: user({ language: 'en-US', time_format: '12', first_weekday: 'sunday' }) })); await settle();
    await showView(card, 'day');
    const chips = dayChips(card);
    assert.deepEqual(chips.map((c) => c.day), [SUN, 0, 1, 2, 3, 4, 5]);
    assert.deepEqual(chips.map((c) => c.text), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    assert.deepEqual(chips.map((c) => c.letter), ['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    assert.equal(chips[0].title, 'Sunday');
    assert.equal(dayLabel(card), 'Fri');
  });

  test('a day picked shows that day; today keeps its dot, and only today stands out', async () => {
    const card = createCard(fakeHass()); await settle();
    await showView(card, 'day');
    assert.ok($(card, '.dgroup.today'));
    assert.equal($$(card, '.now').length, 2);
    await pickDay(card, WED);
    assert.deepEqual(daysShown(card), [WED]);
    assert.equal(dayLabel(card), 'Mer');
    assert.deepEqual(dayChips(card).filter((c) => c.today).map((c) => c.day), [FRI]);
    assert.deepEqual(dayChips(card).filter((c) => c.picked).map((c) => c.day), [WED]);
    assert.equal($(card, '.dgroup.today'), null);
    assert.equal($$(card, '.now').length, 0);
  });

  test('the dot of today shows in every schedule; the current time in the active schedule only', async () => {
    const card = createCard(fakeHass()); await settle();
    await showView(card, 'day');
    await showSchedule(card, 'away');
    assert.deepEqual(dayChips(card).filter((c) => c.today).map((c) => c.day), [FRI]);
    assert.equal(dayLabel(card), 'Ven');
    assert.equal($$(card, '.now').length, 0);
  });

  test('at midnight, the Day view on today moves on to the new today, and the dot with it', async () => {
    mock.timers.setTime(new Date('2026-10-16T23:59:50+02:00').getTime());
    const card = createCard(fakeHass()); await settle();
    await showView(card, 'day');
    mock.timers.setTime(new Date('2026-10-17T00:00:20+02:00').getTime());
    await redraw(card);
    assert.deepEqual(daysShown(card), [SAT]);
    assert.deepEqual(dayChips(card).filter((c) => c.today).map((c) => c.day), [SAT]);
  });

  test('at midnight, a day picked by hand stays; the dot of today moves', async () => {
    mock.timers.setTime(new Date('2026-10-16T23:59:50+02:00').getTime());
    const card = createCard(fakeHass()); await settle();
    await showView(card, 'day');
    await pickDay(card, WED);
    mock.timers.setTime(new Date('2026-10-17T00:00:20+02:00').getTime());
    await redraw(card);
    assert.deepEqual(daysShown(card), [WED]);
    assert.deepEqual(dayChips(card).filter((c) => c.today).map((c) => c.day), [SAT]);
  });
});

describe('editing from the Day view', () => {
  test('a slot changed on Saturday changes Saturday, not Sunday, though they share a row in the Week view', async () => {
    const card = createCard(fakeHass(), { show: ['climate.salon'] }); await settle();
    await showView(card, 'day');
    await pickDay(card, SAT);
    await cutSlot(card, 'climate.salon', SAT, 12 * 60);
    assert.notDeepEqual(day(card, 'climate.salon', SAT), WEEKEND);
    assert.deepEqual(day(card, 'climate.salon', SUN), WEEKEND);
    await showView(card, 'week');
    assert.deepEqual(daysShown(card), [MON, SAT, SUN]);
  });

  test('a day pasted on Saturday goes to Saturday alone', async () => {
    const card = createCard(fakeHass(), { show: ['climate.salon'] }); await settle();
    await showView(card, 'day');
    await copyDay(card, 'climate.salon', FRI);
    await pickDay(card, SAT);
    await pasteDay(card, 'climate.salon', SAT);
    assert.deepEqual(day(card, 'climate.salon', SAT), WEEKDAY);
    assert.deepEqual(day(card, 'climate.salon', SUN), WEEKEND);
  });

  test('copying a day to the weekdays from the Day view copies it to each weekday', async () => {
    const card = createCard(fakeHass(), { show: ['climate.salon'] }); await settle();
    await showView(card, 'day');
    await pickDay(card, SAT);
    await copyDay(card, 'climate.salon', SAT, 'weekdays');
    assert.deepEqual(wholeWeek(card, 'climate.salon'), Array(7).fill(WEEKEND));
  });

  test('today\'s ⋮ still starts an override; another day\'s does not', async () => {
    const card = createCard(fakeHass()); await settle();
    await showView(card, 'day');
    openMenu(card, 'climate.salon', FRI); await settle();
    assert.ok(control(card, 'override-new', { climate: 'climate.salon' }));
    act(card, 'override-new', { climate: 'climate.salon' }); await settle();
    assert.ok($(card, 'chauffage-override-popover .editor'));
    await pickDay(card, WED);
    openMenu(card, 'climate.salon', WED); await settle();
    assert.equal(control(card, 'override-new'), null);
  });

  test('picking another day closes the popover of a slot of the day left', async () => {
    const card = createCard(fakeHass(), { show: ['climate.salon'] }); await settle();
    await showView(card, 'day');
    $(card, '.bar .seg').click(); await settle();
    assert.ok($(card, '.seg.sel'));
    await pickDay(card, WED);
    assert.equal($(card, '.seg.sel'), null);
    assert.equal($(card, 'chauffage-slot-popover .editor'), null);
  });
});

describe('the history in the Day view', () => {
  const HISTORY = {
    'climate.salon': [[new Date('2026-10-14T06:00:00+02:00').getTime() / 1000, 18, 20], [new Date('2026-10-16T08:00:00+02:00').getTime() / 1000, 19, 20]],
    'climate.bureau': [],
  };
  const historyHass = () => fakeHass({ reply: (msg) => (msg.type === 'chauffage/history' ? HISTORY : null) });
  const curve = (card, climate, d) => !!$(card, `.bar[data-climate="${climate}"][data-day="${d}"] .history`);

  test('the history shows the measured curve of the day chosen', async () => {
    const card = createCard(historyHass(), { show: ['climate.salon'] }); await settle();
    await showView(card, 'day');
    act(card, 'history'); await settle(); await settle();
    assert.ok(curve(card, 'climate.salon', FRI));
    await pickDay(card, WED);
    assert.ok(curve(card, 'climate.salon', WED));
  });
});

describe('the thermostats menu', () => {
  test('a card with a single thermostat has no thermostats menu', async () => {
    const card = createCard(fakeHass(), { thermostats: ['climate.salon'] }); await settle();
    assert.equal(control(card, 'thermostats-menu'), null);
  });

  test('All comes first, then the thermostats', async () => {
    const card = createCard(fakeHass(), { show: ['climate.bureau'] }); await settle();
    await openThermostatsMenu(card);
    const items = $$(card, '.thermo-menu [role="menuitemcheckbox"]').map((el) => el.dataset.act);
    assert.deepEqual(items, ['show-all', 'show-thermostat', 'show-thermostat']);
    assert.ok($(card, '.thermo-menu [data-act="show-all"] + .sep'));
    await showAll(card);
    assert.deepEqual(shown(card), ['climate.salon', 'climate.bureau']);
  });

  test('unticking All shows the first thermostat alone, and the menu stays open', async () => {
    const card = createCard(fakeHass()); await settle();
    await openThermostatsMenu(card);
    assert.equal(control(card, 'show-all').getAttribute('aria-checked'), 'true');
    await showAll(card);
    assert.deepEqual(shown(card), ['climate.salon']);
    assert.ok($(card, '.thermo-menu'));
    assert.equal(control(card, 'show-all').getAttribute('aria-checked'), 'false');
    await showAll(card);
    assert.deepEqual(shown(card), ['climate.salon', 'climate.bureau']);
  });

  test('Only shows that thermostat alone, ticked, and the menu stays open', async () => {
    const card = createCard(fakeHass()); await settle();
    await openThermostatsMenu(card);
    assert.equal(text(control(card, 'show-only', { climate: 'climate.bureau' })), 'Seul');
    await showOnly(card, 'climate.bureau');
    assert.deepEqual(shown(card), ['climate.bureau']);
    assert.ok($(card, '.thermo-menu'));
    assert.equal(control(card, 'show-thermostat', { climate: 'climate.bureau' }).getAttribute('aria-checked'), 'true');
    await tickThermostat(card, 'climate.salon');
    assert.deepEqual(shown(card), ['climate.salon', 'climate.bureau']);
  });

  test('after Only then All, "Copy the week of" goes back to the first thermostat shown', async () => {
    const card = createCard(fakeHass()); await settle();
    await showOnly(card, 'climate.bureau');
    assert.match(text(control(card, 'copyweek-menu')), /Bureau/);
    await showAll(card);
    assert.match(text(control(card, 'copyweek-menu')), /Salon/);
  });
});

describe('the menu of today\'s row', () => {
  const items = (card) => $$(card, '.menu .mi').map((el) => el.dataset.act);

  test('New override comes first, in the Week view and in the Day view', async () => {
    const card = createCard(fakeHass()); await settle();
    openMenu(card, 'climate.salon', MON); await settle(); // Mon–Fri, with today
    assert.equal(items(card)[0], 'override-new');
    openMenu(card, 'climate.salon', MON); await settle(); // closes it
    await showView(card, 'day');
    openMenu(card, 'climate.salon', FRI); await settle();
    assert.equal(items(card)[0], 'override-new');
    assert.ok(items(card).includes('copy-day'));
  });
});
