import { LitElement, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { chipStyle } from '../../colors.ts';
import { PopoverPlacement } from '../../controllers/popover-placement.ts';
import type { ChauffageProgrammeCard } from '../../cards/programme-card.ts';

// The popover of the block of a layer selected (the card's `_layerSel`), under the block: its
// preset, or Delete (nothing is drawn there then).
// It draws in the card's light DOM, and is drawn again with the card.
export class ChauffageLayerPopover extends LitElement {
  static properties = {
    card: { attribute: false, hasChanged: () => true },
  };

  declare card: ChauffageProgrammeCard;
  placement = new PopoverPlacement(this, {
    card: () => this.card,
    frame: () => this.card && this.card.renderRoot.querySelector('ha-card'),
    target: () => this.card && this.card.renderRoot.querySelector('.lblock.sel'),
    key: () => JSON.stringify(this.card && this.card._layerSel),
  });

  createRenderRoot() {
    return this;
  }

  render() {
    const card = this.card;
    const sel = card && card._layerSel;
    if (!sel) return nothing;
    const { climate, layer, day, idx } = sel;
    const loc = card._loc;
    const t = loc.t;
    const block = card._draft.layerBlocks(climate, layer, day)[idx];
    const named = card._source().layers(card._schedule).find((l) => l.id === layer);
    const chips = card._presets().map((l) => html`<button data-act="layer-preset" data-preset=${l.id} class=${block.preset === l.id ? 'on' : ''} style=${chipStyle(l, null)}
      @click=${() => card._setLayerPreset(l.id)}>${l.name}</button>`);
    return keyed(JSON.stringify(sel), html`<div class="editor">
      <div class="ed-head">
        <strong>${named.name} · ${card._moreInfoLink(climate)} · ${card._rowLabel(day, 'long')}</strong>
        <span>${loc.time(block.start)} → ${loc.time(block.end)}</span>
        <button class="btn icon close" data-act="layer-close" @click=${() => card._closeLayerBlock()} title=${t('close')}>✕</button>
      </div>
      <div class="ed-body"><div class="presets">${chips}</div></div>
      <div class="ed-actions"><button class="btn" data-act="layer-delete" @click=${() => card._deleteLayerBlock()}>${t('delete')}</button></div>
    </div>`);
  }
}
