import { html } from 'lit';
import type { ChauffageProgrammeCard } from '../../cards/programme-card.ts';

// The names shown, invisible, in every cell of the names column: each row sizes the column on
// the longest one, so that all rows (separate grids) have the same column. With layers, their
// names too
export const nameSizer = (card: ChauffageProgrammeCard) => html`<span class="sizer" aria-hidden="true">${card._shown.map((c) => html`<span>${card._name(c)}</span>`)}${
  card._source().layers(card._schedule).map((l) => html`<span class="lsize">${l.name}</span>`)}</span>`;
