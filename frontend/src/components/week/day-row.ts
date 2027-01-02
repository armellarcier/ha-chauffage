import { html, nothing } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { ICON_DOWN, ICON_MORE, todayIdx } from '../../common.ts';
import { layerRows } from './layer-rows.ts';
import { nameSizer } from './name-sizer.ts';
import { slotBar } from './slot-bar.ts';
import type { ChauffageProgrammeCard } from '../../cards/programme-card.ts';

// A row of days (in display order), drawn and edited through its first day: a bar per thermostat
// shown, each with its ⋮. In a schedule with layers, each bar opens on its layers, with its chevron
export function dayRow(card: ChauffageProgrammeCard, days: number[], showNow: boolean) {
  const d = days[0];
  const loc = card._loc;
  const layered = card._layered();
  const named = card._shown.length > 1 || layered;
  const subs = card._shown.map((climate) => {
    const segs = card.week(climate)[d];
    const m = card._menu;
    const open = m && m.climate === climate && m.day === d;
    const opened = card._isOpen(climate, d);
    const chevron = layered ? html`<button class=${`chev${opened ? ' open' : ''}`} data-act="toggle-row" data-climate=${climate} data-day=${d}
      @click=${() => card._toggleRow(climate, d)} title=${loc.t(opened ? 'closeRow' : 'openRow')} aria-label=${loc.t(opened ? 'closeRow' : 'openRow')} aria-expanded=${String(opened)}>${unsafeHTML(ICON_DOWN)}</button>` : nothing;
    const sub = html`<div class="sub">
      ${chevron}${named ? html`<div class="name" title=${loc.t('open', { name: card._name(climate) })}>${card._moreInfoLink(climate)}${nameSizer(card)}</div>` : nothing}
      ${slotBar(card, climate, segs, days, showNow)}
      ${card._hasMenu(climate, d)
    ? html`<button class=${`ibtn${open ? ' open' : ''}`} data-act="menu" data-climate=${climate} data-day=${d} @click=${(e) => card._toggleMenu(climate, d, e.currentTarget)} title=${loc.t('copyPaste')}>${unsafeHTML(ICON_MORE)}</button>`
    : html`<button class="ibtn none" data-act="menu" data-climate=${climate} data-day=${d} disabled aria-hidden="true" tabindex="-1">${unsafeHTML(ICON_MORE)}</button>`}
    </div>`;
    return opened ? html`<div class="opened">${sub}${layerRows(card, climate, d, showNow)}</div>` : sub;
  });
  // Today stands out, except in a week of an inactive schedule stacked under the active one's
  // (a thermostat's page, sheet 'thermostat'): the active week marks it already
  const today = days.includes(todayIdx()) && (card.sheet !== 'thermostat' || card._schedule === card._source().activeSchedule());
  return html`<div class=${`dgroup${today ? ' today' : ''}`}>
    <div class="day" data-day=${d} @click=${() => card._tapDayName(d)}>${loc.daysLabel(days)}</div>
    <div class=${`subs${layered ? ' layered' : ''}`}>${subs}</div>
  </div>`;
}
