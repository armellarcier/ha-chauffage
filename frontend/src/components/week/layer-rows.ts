import { html, nothing } from 'lit';
import { nowMin, pct } from '../../common.ts';
import { layerState, layerTitle } from '../../layers.ts';
import type { ChauffageProgrammeCard } from '../../cards/programme-card.ts';
import { blockStyle, blockTitle } from './layer-blocks.ts';
import { nameSizer } from './name-sizer.ts';

// The rows of an open row's layers: one per layer of the schedule, its blocks edited, nothing drawn
// where it has none. From the weakest to the one that wins: each row overrides the rows above it
export function layerRows(card: ChauffageProgrammeCard, climate: string, day: number, showNow: boolean) {
  const src = card._source();
  const loc = card._loc;
  const presets = card._presets();
  const editable = card._mayEdit(climate);
  const now = showNow && !src.paused(climate) ? html`<div class="now" style=${`left:${pct(nowMin())}%`}></div>` : nothing;
  return [...src.layers(card._schedule)].reverse().map((layer) => {
    const sel = card._layerSel;
    const on = (i) => sel && sel.climate === climate && sel.layer === layer.id && sel.day === day && sel.idx === i;
    const handle = (i, edge, m) => html`<div class="lhandle" data-idx=${i} data-edge=${edge} style=${`left:${pct(m)}%`}><span class="tip">${loc.time(m)}</span></div>`;
    const blocks = card._draft.layerBlocks(climate, layer.id, day).map((b, i) => html`<div class=${`lblock${on(i) ? ' sel' : ''}`} data-idx=${i}
      style=${blockStyle(b, presets, loc)} title=${blockTitle(layer, b, presets, loc)}></div>${editable ? html`${handle(i, 'start', b.start)}${handle(i, 'end', b.end)}` : nothing}`);
    return html`<div class="sub layer-sub"><span class="tree"></span>
      <div class=${`name lname ${layerState(src, card._schedule, layer)}`} title=${layerTitle(layer)}><span class="lname-text">${layer.name}</span>${nameSizer(card)}</div>
      <div class=${`lbar${editable ? '' : ' ro'}`} data-climate=${climate} data-day=${day} data-layer=${layer.id}>${blocks}${now}</div>
      <span></span></div>`;
  });
}
