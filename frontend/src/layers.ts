import { DAY_MIN, hasNoPreset, sameSlot, toHM, withSettings } from './common.ts';
import { parseSlot, slotToArray } from './slots.ts';

// ---------- schedule layers ----------
// A layer's day is stored as slots; a slot without a preset nor settings is a gap, where the layer
// has nothing and the layers below show through. The cards draw and edit it as blocks.

export type Layer = { id: string; name: string; enabled: boolean; condition: string | null };
// A block of a layer: a slot with its end
export type Block = { start: number; end: number; preset: string | null; settings?: any };

const isGap = (s) => !s.preset && !hasNoPreset(s);

// A layer's day from the integration: its slots, in minutes, the gaps included
export const parseLayerDay = (list): any[] => (Array.isArray(list) ? list : []).map(parseSlot)
  .filter((s) => !Number.isNaN(s.start)).sort((a, b) => a.start - b.start);

// A layer's day as blocks, from its slots (parseLayerDay)
export const layerBlocks = (slots): Block[] => slots
  .map((s, i) => withSettings({ start: s.start, end: i < slots.length - 1 ? slots[i + 1].start : DAY_MIN, preset: s.preset }, s.settings))
  .filter((b) => !isGap(b) && b.end > b.start);

// The slots the integration stores for a layer's blocks: a gap where no block is drawn. Two slots
// in a row that are the same are one
export function layerSlots(blocks: Block[]): any[] {
  const slots: any[] = [];
  let at = 0;
  for (const b of blocks.slice().sort((x, y) => x.start - y.start)) {
    if (b.start > at) slots.push({ start: at, preset: null });
    slots.push(withSettings({ start: b.start, preset: b.preset }, b.settings));
    at = b.end;
  }
  if (at < DAY_MIN) slots.push({ start: at, preset: null });
  return slots.filter((s, i) => i === 0 || !sameSlot(slots[i - 1], s))
    .map((s) => (isGap(s) ? [toHM(s.start), null] : slotToArray(s)));
}

// The slot of a day running at a minute (null before its first slot)
const slotIn = (day, m) => day.reduce((found, s) => (s.start <= m ? s : found), null);

// A schedule's day with layers over it, top first (as domain/layers.py, merge_days): at each time,
// the slot of the top layer that has one there, with its settings
export function mergedDay(base, layers) {
  const out = [];
  for (const start of [...new Set<number>([base, ...layers].flat().map((s) => s.start))].sort((a, b) => a - b)) {
    const slot = [...layers, base].map((day) => slotIn(day, start)).find((s) => s && !isGap(s));
    if (slot && !(out.length && sameSlot(out[out.length - 1], slot))) out.push({ ...slot, start });
  }
  return out;
}

// The layer that gives a thermostat its slot at `date`, if any
export function layerAt(src, climate, date: Date): Layer | null {
  const m = date.getHours() * 60 + date.getMinutes();
  const id = src.layersApplying().find((l) => {
    const slot = slotIn(src.layerDay(climate, l, (date.getDay() + 6) % 7), m);
    return slot && !isGap(slot);
  });
  return (id && src.layers(src.activeSchedule()).find((l) => l.id === id)) || null;
}

// Layers drawn over a day, from the lowest of the stack. `state`: 'off' disabled, 'idle' does not
// apply now, '' applies
export type Stack = { layer: Layer; blocks: Block[]; state: '' | 'idle' | 'off' }[];

// How a layer shows: disabled, not applying now, or applying ('')
export const layerState = (src, schedule, layer: Layer): '' | 'idle' | 'off' => (!layer.enabled ? 'off'
  : schedule === src.activeSchedule() && src.layersApplying().includes(layer.id) ? '' : 'idle');

// The layers of a schedule with something on a day: those that apply now, or `all` of them
export const layerStack = (src, schedule, blocksOf: (layer: Layer) => Block[], all = false): Stack => [...src.layers(schedule)].reverse()
  .map((layer) => ({ layer, blocks: blocksOf(layer), state: layerState(src, schedule, layer) }))
  .filter(({ blocks, state }) => blocks.length && (all || !state));

// The lane of each block of a stack: the one that wins at the bottom, and a new lane only where
// blocks collide in time. `depth`: how many lanes
export function stackLanes(stack: Stack) {
  const laneOf = new Map<Block, number>();
  const lanes: Block[][] = [];
  for (const { blocks } of [...stack].reverse()) {
    for (const block of blocks) {
      let lane = lanes.findIndex((taken) => !taken.some((b) => block.start < b.end && b.start < block.end));
      if (lane < 0) lane = lanes.push([]) - 1;
      lanes[lane].push(block);
      laneOf.set(block, lane);
    }
  }
  return { laneOf, depth: lanes.length };
}

// The tooltip of a layer's title: its name, and when it applies
export const layerTitle = (layer: Layer) => (layer.condition ? `${layer.name}\n${layer.condition}` : layer.name);
