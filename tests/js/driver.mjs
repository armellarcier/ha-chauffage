// The driver: what a test does with a card, and what it reads from it, as a user would.
//
// Tests go through the driver, never through the card's private members. The driver clicks,
// types and reads the DOM, and reads what the card sent to the fake Home Assistant.
//
// A few functions still reach into the card, because the DOM doesn't show what they need, or
// because a user can't do it in a test (a timer, a panel's options). Each one says so with an
// "Internal:" comment. The phase that rewrites that part of the card rewrites these functions,
// and no test.
import { serializeDay } from '../../frontend/src/index.ts';
import { $, $$ } from './houses/dom.mjs';

export { $, $$, change, click, icons, rgb, text, week } from './houses/dom.mjs';

// ----- clicking -----

const selector = (act, data) => `[data-act="${act}"]${Object.entries(data)
  .map(([key, value]) => `[data-${key}="${value}"]`).join('')}`;

/** The control `[data-act="act"]` with these `data-*` attributes, or null. */
export const control = (card, act, data = {}) => $(card, selector(act, data));

/**
 * Clicks the control `[data-act="act"]` with these `data-*` attributes, for example
 * `act(card, 'preset', { preset: 'eco' })`. The control must be on screen.
 */
export function act(card, name, data = {}) {
  const el = control(card, name, data);
  if (!el) throw new Error(`no control ${selector(name, data)} on screen`);
  el.click();
  return el;
}

/** Lets the card finish what a click started: its calls to Home Assistant, and their answers. */
export const settle = () => new Promise((resolve) => { setImmediate(resolve); });

/**
 * Waits until Lit has drawn the element, and no longer: its calls to Home Assistant may not be
 * answered yet. For example, to see a control wait for an answer.
 */
export const drawn = (el) => el.updateComplete;

// ----- the week -----

/**
 * A thermostat's day, as the card would save it, in the schedule shown or in `schedule`.
 * Internal: the DOM doesn't show the fan or the vanes a slot sets.
 */
export const day = (card, climate, d = 0, schedule) => serializeDay(card._draft.week(climate, schedule ?? card.schedule)[d]);

/** The slot whose popover is open: { climate, day, idx }, or null. */
export function selected(card) {
  const seg = $(card, '.bar .seg.sel');
  if (!seg) return null;
  const bar = seg.parentElement;
  return { climate: bar.dataset.climate, day: Number(bar.dataset.day), idx: Number(seg.dataset.idx) };
}

/**
 * Opens the popover of a slot.
 * Internal: a tap on a slot of the same row within 400 ms is a double tap, which cuts the slot.
 */
export async function openSlot(card, climate, idx, d = 0) {
  card._draft.selection = { climate, day: d, idx };
  card.requestUpdate();
  await settle();
}

// One pixel per minute on a row: a click's clientX is a time of day in minutes
const geometry = (el) => {
  el.getBoundingClientRect = () => ({ left: 0, width: 1440, top: 0, right: 1440, bottom: 40, height: 40 });
  return el;
};

/** A row of the week: the bar of a thermostat's day, one pixel per minute. */
export const row = (card, climate, d = 0) => geometry($(card, `.bar[data-climate="${climate}"][data-day="${d}"]`));

/** The slot running at a time of day (in minutes), on a row. */
export function slotAt(card, climate, minute, d = 0) {
  const segs = $$(card, `.bar[data-climate="${climate}"][data-day="${d}"] .seg`);
  // A slot starts where its style places it, in percent of the day
  return segs.filter((seg) => Math.round(parseFloat(seg.style.left) * 14.4) <= minute).at(-1);
}

/** A tap on a row, at a time of day (in minutes). */
export function tapAt(card, climate, minute, d = 0) {
  row(card, climate, d);
  slotAt(card, climate, minute, d)
    .dispatchEvent(new window.MouseEvent('click', { bubbles: true, composed: true, cancelable: true, clientX: minute }));
}

/** Two taps at a time of day, on the slot running then: they cut the slot there. */
export async function doubleTap(card, climate, minute, d = 0) {
  tapAt(card, climate, minute, d);
  await settle();
  tapAt(card, climate, minute, d);
  await settle();
}

/**
 * A piece of a slot, cut at a time of day by a double tap, then set to `preset` in its popover.
 * By default, a preset that neither the slot nor the next one has.
 */
export async function cutSlot(card, climate, d, minute, preset) {
  await doubleTap(card, climate, minute, d);
  const sel = selected(card);
  if (!sel || sel.climate !== climate) return;
  const slots = day(card, climate, sel.day).map((slot) => slot.split(' ')[1]);
  const other = preset || ['comfort', 'eco', 'boost', 'frost'].find((id) => id !== slots[sel.idx] && id !== slots[sel.idx + 1]);
  act(card, 'preset', { preset: other });
  await settle();
}

// ----- layers -----

/** The row of a layer, in a row of the week open on its layers: one pixel per minute, or null. */
export const layerRow = (card, climate, layer, d = 0) => {
  const el = $(card, `.lbar[data-climate="${climate}"][data-day="${d}"][data-layer="${layer}"]`);
  return el && geometry(el);
};

/**
 * The blocks of a layer on a day, in minutes: [[start, end, preset], …].
 * Internal: the DOM places a block in percent, and doesn't name its preset.
 */
export const layerDay = (card, climate, layer, d = 0) => card._draft.layerBlocks(climate, layer, d).map((b) => [b.start, b.end, b.preset]);

/**
 * A layer's condition being typed is tried at once.
 * Internal: as tryRulesAtOnce.
 */
export function tryConditionAtOnce(card) {
  for (const list of $$(card, 'chauffage-layer-list')) list._tried.delay = 0;
}

// ----- the menu of a row -----

/** Opens the menu of a row, with its ⋮ button. */
export const openMenu = (card, climate, d = 0) => act(card, 'menu', { climate, day: d });

/**
 * Copies a day from its row's menu: `to` is "weekdays", "weekend", "all" or "others" (the other
 * thermostats shown), or nothing to copy the day to the clipboard.
 */
export async function copyDay(card, climate, d, to) {
  openMenu(card, climate, d);
  await settle();
  act(card, to ? `fill-${to}` : 'copy-day', { climate, day: d });
  await settle();
}

// ----- overrides -----

// The row of today, drawn through its first day: on a Sunday grouped with Saturday, Saturday's
const today = (card) => {
  const row = $(card, '.dgroup.today .day');
  return row ? Number(row.dataset.day) : (new Date().getDay() + 6) % 7;
};

/**
 * Opens the popover of a thermostat's override: a tap on the override, or "New override" in
 * the menu of today's row when the thermostat has none.
 */
export async function openOverride(card, climate) {
  const band = $(card, `.override[data-climate="${climate}"]`);
  if (band) band.click();
  else {
    openMenu(card, climate, today(card));
    await settle();
    act(card, 'override-new', { climate });
  }
  await settle();
}

/** The week has changes not saved yet: the save bar is on screen. */
export const unsaved = (card) => !!$(card, '.savebar');

/** Clicks Save, and waits for the answer of the integration. */
export async function save(card) {
  act(card, 'save');
  await settle();
}

// ----- the card and the clock -----

/**
 * Draws the card again, as its timer does every 30 seconds.
 * Internal: the timer runs on the real clock.
 */
export async function redraw(card) {
  card.requestUpdate();
  await settle();
}

// ----- more of the week -----

/** The row of a thermostat that shows a day of the week: its first day, as the days may be grouped. */
export const rowOf = (card, climate, d) => Math.max(...$$(card, `.bar[data-climate="${climate}"]`)
  .map((bar) => Number(bar.dataset.day)).filter((first) => first <= d));

/** The rows of the week, by the names of their days, for example `['Lun–Ven', 'Sam, Dim']`. */
export const rows = (card) => $$(card, '.dgroup .day').map((el) => el.textContent);

/** A thermostat's whole week, as the card would save it: its 7 days (see `day()`). */
export const wholeWeek = (card, climate, schedule) => [0, 1, 2, 3, 4, 5, 6].map((d) => day(card, climate, d, schedule));

/** Pastes the day copied (see `copyDay`) on a row, from the row's menu. */
export async function pasteDay(card, climate, d) {
  openMenu(card, climate, d);
  await settle();
  act(card, 'paste-day', { climate, day: d });
  await settle();
}

/**
 * Sets every slot of a thermostat's week to heat or to cool (`mode`), with "All heat" or
 * "All cool" in the menu of its first row.
 */
export async function weekHvac(card, climate, mode) {
  const first = Number($$(card, `.bar[data-climate="${climate}"]`)[0].dataset.day);
  openMenu(card, climate, first);
  await settle();
  act(card, 'week-hvac', { climate, mode });
  await settle();
}

/**
 * Places the open popover, as the card does a frame after it draws, from the sizes the test gave
 * to the card, the row and the popover.
 * Internal: the card waits for frames the simulated browser doesn't paint, and jsdom measures nothing.
 */
export const placePopover = (card) => card._placeEditor();

/**
 * Asks the card to save its weeks, as its Save button does, even when the card shows no Save
 * button. Resolves to true once saved.
 * Internal: checks that the card refuses a save that the access level forbids, without a button.
 */
export const trySave = (card) => card._save();

// ----- the header: the schedule menu and the thermostats menu -----

/** Opens the thermostats menu, from its button in the header, unless it is open. */
export async function openThermostatsMenu(card) {
  if ($(card, '.thermo-menu')) return;
  act(card, 'thermostats-menu');
  await settle();
}

/** The thermostats of the card, in the order of the thermostats menu. Opens the menu, then closes it. */
export async function thermostats(card) {
  await openThermostatsMenu(card);
  const list = $$(card, '[data-act="show-thermostat"]').map((item) => item.dataset.climate);
  escape();
  await settle();
  return list;
}

/** The thermostats shown: the thermostats of the rows of the week, in their order. */
export const shown = (card) => [...new Set($$(card, '.bar[data-climate]').map((bar) => bar.dataset.climate))];

/** Ticks or unticks a thermostat in the thermostats menu. The menu stays open. */
export async function tickThermostat(card, climate) {
  await openThermostatsMenu(card);
  act(card, 'show-thermostat', { climate });
  await settle();
}

/** Taps *All* in the thermostats menu: ticks it, or unticks it when every thermostat shows. */
export async function showAll(card) {
  await openThermostatsMenu(card);
  act(card, 'show-all');
  await settle();
}

/** Opens the schedule menu, from its button in the header, unless it is open. */
export async function openSchedules(card) {
  if ($(card, '.sched-menu')) return;
  act(card, 'schedule-menu');
  await settle();
}

/** Shows a schedule's week: picks the schedule in the schedule menu. */
export async function showSchedule(card, schedule) {
  await openSchedules(card);
  act(card, 'show-schedule', { schedule });
  await settle();
}

/**
 * The schedules of the schedule menu, in its order: `{ id, name, active, shown, icon }`. `active`:
 * the schedule has the green dot, `shown`: its week is shown, `icon`: the icon chosen for it, or
 * null. Opens the menu, then closes it.
 */
export async function schedules(card) {
  await openSchedules(card);
  const list = $$(card, '[data-act="show-schedule"]').map((item) => ({
    id: item.dataset.schedule,
    name: item.querySelector('.tm-name').textContent.trim(),
    active: !!item.querySelector('.dot:not(.off)'),
    shown: item.getAttribute('aria-checked') === 'true',
    icon: item.querySelector('ha-icon') ? item.querySelector('ha-icon').getAttribute('icon') : null,
  }));
  escape();
  await settle();
  return list;
}

/** The active schedule: the one with the green dot in the schedule menu, or null. */
export async function activeSchedule(card) {
  const active = (await schedules(card)).find((s) => s.active);
  return active ? active.id : null;
}

/** Starts a new schedule: *New schedule* in the schedule menu. */
export async function newSchedule(card) {
  await openSchedules(card);
  act(card, 'schedule-new');
  await settle();
}

/**
 * The schedule a card shows: the schedule of the header's button. A week alone (a page of the
 * panel) has no header, and names its schedule only in the panel's heading: the card says it.
 */
export function scheduleShown(card) {
  const button = $(card, '[data-act="schedule-menu"][data-schedule]');
  return button ? button.dataset.schedule : card.schedule;
}

/** The icon on the header's button of the schedule shown, or null. */
export function scheduleShownIcon(card) {
  const icon = $(card, '[data-act="schedule-menu"] ha-icon');
  return icon ? icon.getAttribute('icon') : null;
}

/** Opens the menu of the schedule shown, as the panel's ⋮ above the card does, under `button`. */
export const openScheduleMenuFrom = (card, button = null) => card.openScheduleMenu(button);

/**
 * The names of the schedules whose week has changes not saved yet, as the save bar of a
 * thermostat's sheet lists them: [] when the sheet has no save bar.
 */
export function unsavedWeeks(panel) {
  const bar = $(panel, '.sheet-savebar .dirty');
  if (!bar) return [];
  const names = bar.textContent.replace(/\s+/g, ' ').split(':').slice(1).join(':').trim();
  return names ? names.split(', ') : [];
}

// ----- the history -----

/** The history is shown: its button is on. */
export const historyShown = (card) => $$(card, '[data-act="history"].on').length > 0;

/**
 * A week of the panel shows the history of its days, as the panel's switch asks.
 * Internal: a week of the panel has no History button, and it draws the history only once the
 * recorder has answered.
 */
export const historyAsked = (card) => card._history.shown;

/**
 * The measured temperature of a thermostat's day, as the history drew it: pieces of
 * [minute, temperature] points.
 * Internal: the DOM draws the curve smoothed, not the temperatures it was drawn from.
 */
export const measured = (card, climate, d) => card._history.days[climate][d].current;

// ----- the presets tab and the rules -----

/** Clicks Apply in the popover of a preset or a cell, and waits for the answer of the integration. */
export async function applyCell(card) {
  act(card, 'cell-apply');
  await settle();
}

/** Clicks Save under the rules, and waits for the answer of the integration. */
export async function saveRules(card) {
  act(card, 'rules-save');
  await settle();
}

/**
 * Rules being typed are tried at once, and the rules shown are tried again now.
 * Internal: the card waits for a pause of 400 ms in the typing, on the real clock.
 */
export function tryRulesAtOnce(card) {
  const view = $(card, 'chauffage-rules-view');
  view._tried.delay = 0;
  view._tried.again();
  view.requestUpdate();
}

// ----- the page and the settings dialog -----

/** Presses Escape: the cards close their menus and popovers. */
export const escape = () => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));

/**
 * Counts the reloads of the page that a card or the panel asks for, from now on: returns a
 * function that gives the count. The page is not reloaded.
 * Internal: jsdom can't reload a page. A reload empties the browser's caches first: the caches
 * count it, and never answer, so the reload stops there.
 */
export function watchReloads() {
  let count = 0;
  window.caches = { keys: () => { count += 1; return new Promise(() => {}); } };
  return () => count;
}

/**
 * Draws the settings dialog again, as its timer does 3 seconds after a setting is saved, to take
 * the "saved" mark away.
 * Internal: the timer runs on the real clock.
 */
export const redrawDialog = (dialog) => dialog.requestUpdate();

// ----- the Week and Day views -----

/** The view the card shows: 'week' or 'day', as the Week / Day switch of the header says. */
export const view = (card) => {
  const on = $(card, '[data-act="view"][aria-pressed="true"]');
  return on ? on.dataset.view : 'week';
};

/** Shows the *Week* or the *Day* view (`which`), with the switch of the header. */
export async function showView(card, which) {
  act(card, 'view', { view: which });
  await settle();
}

/**
 * The days of the week of the *Day* view, as their chips show them, in order:
 * `{ day, text, letter, title, today, picked }`. `letter`: what the chip shows on a narrow card,
 * `today`: the chip has the dot of today.
 */
export const dayChips = (card) => $$(card, '[data-act="pick-day"]').map((chip) => ({
  day: Number(chip.dataset.day),
  text: chip.textContent.trim(),
  letter: chip.dataset.letter,
  title: chip.getAttribute('title'),
  today: chip.classList.contains('today'),
  picked: chip.getAttribute('aria-pressed') === 'true',
}));

/** Picks a day in the *Day* view: taps its chip. `d` is 0 for Monday … 6 for Sunday. */
export async function pickDay(card, d) {
  act(card, 'pick-day', { day: d });
  await settle();
}

/** The days the week shows, by their rows: in the *Day* view, the one day shown. */
export const daysShown = (card) => $$(card, '.dgroup .day').map((el) => Number(el.dataset.day));

/** Taps *Only* on a thermostat's row of the thermostats menu: shows that thermostat alone. */
export async function showOnly(card, climate) {
  await openThermostatsMenu(card);
  act(card, 'show-only', { climate });
  await settle();
}

