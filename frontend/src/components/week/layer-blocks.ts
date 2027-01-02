import { html } from 'lit';
import { slotColor } from '../../colors.ts';
import { hasNoPreset, isOff, pct, slotMode } from '../../common.ts';
import { OFF_COLOR, hvacSlotStyle } from '../../hvac.ts';
import { stackLanes } from '../../layers.ts';
import type { Block, Layer, Stack } from '../../layers.ts';
import { slotName } from '../../override-edit.ts';
import { presetOf } from '../../presets.ts';

// Where a block of a layer is on its day, and its color
export const blockStyle = (block: Block, presets, loc) => `left:${pct(block.start)}%;width:${pct(block.end - block.start)}%;${
  isOff(block) ? `background:${OFF_COLOR}` : hasNoPreset(block) ? hvacSlotStyle(slotMode(block))
    : `background:${slotColor(presetOf(presets, block.preset, loc), block)}`}`;

// "Office occupied · 09:00 → 17:00 · Comfort"
export const blockTitle = (layer: Layer, block: Block, presets, loc) =>
  `${layer.name} · ${loc.time(block.start)} → ${loc.time(block.end)} · ${slotName(block, presets, loc)}`;

// What a day needs to know to make room for a stack (see .bar in LAYER_BLOCK_STYLE)
export const stackStyle = (stack: Stack) => (stack.length ? `--count:${stackLanes(stack).depth}` : '');

// A stack drawn over a day, each block in its lane. Shared by the schedule card and the more-info
// block
export function stackTemplate(stack: Stack, presets, loc) {
  const { laneOf } = stackLanes(stack);
  return stack.flatMap(({ layer, blocks, state }) => blocks.map((block) => html`<div class=${`layer-block${state ? ` ${state}` : ''}`}
    data-layer=${layer.id} data-preset=${block.preset || ''} data-lane=${laneOf.get(block)}
    style=${`--lane:${laneOf.get(block)};${blockStyle(block, presets, loc)}`} title=${blockTitle(layer, block, presets, loc)}><span>${layer.name}</span></div>`));
}
