import { html, nothing } from 'lit';
import { todayIdx } from '../../common.ts';
import { dayRow } from './day-row.ts';
import { nameSizer } from './name-sizer.ts';
import type { ChauffageProgrammeCard } from '../../cards/programme-card.ts';

// The week of the thermostats shown: the scale of the hours, then a row per day, or per group of
// identical days
export function weekGrid(card: ChauffageProgrammeCard) {
  const loc = card._loc;
  // With layers, each row has a chevron and its thermostat's name, even alone
  const layered = card._layered();
  const named = card._shown.length > 1 || layered;
  const today = todayIdx();
  const active = card._schedule === card._source().activeSchedule();
  const ticks = [0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => html`<span class=${h % 6 ? 'minor' : nothing} style=${`left:${(h / 24) * 100}%`}>${loc.tick(h)}</span>`);
  // The column of the days fits the longest label (on two lines at most)
  const rows = card._rows;
  const dayWidth = Math.min(72, Math.max(36, ...rows.map((r) => loc.daysLabel(r).length * 8 + 4)));
  return html`<div class="days" style=${`--day-w:${dayWidth}px`}>
    <div class=${`scale${layered ? ' layered' : ''}`}><div></div>${layered ? html`<span></span>` : nothing}${named ? html`<div class="name">${nameSizer(card)}</div>` : nothing}<div class="ticks">${ticks}</div><div></div></div>
    ${rows.map((r) => dayRow(card, r, r.includes(today) && active))}
  </div>`;
}
