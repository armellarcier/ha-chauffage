import type { ReactiveController } from 'lit';
import { DAY_MIN, pct } from '../common.ts';
import type { ChauffageProgrammeCard } from '../cards/programme-card.ts';
import { TOUCH_SLOP } from './slot-drag.ts';

// Dragging the start or the end of a layer's block, never past the blocks around it. As SlotDrag:
// the gesture moves the block in place, the release puts it back as Lit drew it, then commits the
// new time. By touch, a mostly vertical swipe is a scroll, and moves nothing (#67).
export class LayerDrag implements ReactiveController {
  card: ChauffageProgrammeCard;
  drag: any = null;
  // When a block was resized last: the click that follows opens no popover
  movedAt = 0;

  constructor(card: ChauffageProgrammeCard) {
    this.card = card;
    card.addController(this);
  }

  hostDisconnected() {
    this.cancel();
  }

  get active() {
    return !!this.drag;
  }

  // A press on a handle of a block starts a drag: true
  down(e): boolean {
    const handle = e.target.closest('.lhandle');
    if (!handle) return false;
    const bar = handle.parentElement;
    const { climate, layer } = bar.dataset;
    if (!this.card._mayEdit(climate)) return false;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    handle.classList.add('drag');
    const day = Number(bar.dataset.day);
    const idx = Number(handle.dataset.idx);
    const { start, end } = this.card._draft.layerBlocks(climate, layer, day)[idx];
    const block = bar.querySelector(`.lblock[data-idx="${idx}"]`);
    const tip = [...handle.querySelector('.tip').childNodes].find((n) => n.nodeType === 3);
    this.drag = {
      climate, layer, day, idx, edge: handle.dataset.edge, bar, handle, block, tip, start, end, moved: false,
      touch: e.pointerType === 'touch', x0: e.clientX, y0: e.clientY,
      drawn: { handle: handle.style.left, left: block.style.left, width: block.style.width, tip: tip.data },
    };
    return true;
  }

  move(e) {
    const d = this.drag;
    if (!d) return;
    const card = this.card;
    if (d.touch && !d.started) {
      const dx = Math.abs(e.clientX - d.x0);
      const dy = Math.abs(e.clientY - d.y0);
      if (dy > dx && dy >= TOUCH_SLOP) { this.cancel(); return; }
      if (dx < TOUCH_SLOP) return;
      d.started = true;
    }
    const step = card._config.step;
    const others = card._draft.layerBlocks(d.climate, d.layer, d.day).filter((_, i) => i !== d.idx);
    const m = card._snap(card._minuteAt(d.bar, e.clientX));
    if (d.edge === 'start') {
      const previous = Math.max(0, ...others.filter((b) => b.end <= d.start).map((b) => b.end));
      d.start = Math.max(previous, Math.min(d.end - step, m));
    } else {
      const next = Math.min(DAY_MIN, ...others.filter((b) => b.start >= d.end).map((b) => b.start));
      d.end = Math.min(next, Math.max(d.start + step, m));
    }
    d.moved = true;
    d.handle.style.left = `${pct(d[d.edge])}%`;
    d.block.style.left = `${pct(d.start)}%`;
    d.block.style.width = `${pct(d.end - d.start)}%`;
    d.tip.data = card._loc.time(d[d.edge]);
  }

  // The pointer released: the new time is committed. True if it ended a drag
  up(): boolean {
    const d = this.drag;
    if (!d) return false;
    this.cancel();
    if (!d.moved) return true;
    this.movedAt = Date.now();
    Object.assign(this.card._draft.layerBlocks(d.climate, d.layer, d.day)[d.idx], { start: d.start, end: d.end });
    this.card._commitLayer(d.climate, d.layer, d.day);
    return true;
  }

  // The block goes back to where Lit drew it, and what came during the drag is drawn
  cancel() {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    d.handle.classList.remove('drag');
    d.handle.style.left = d.drawn.handle;
    d.block.style.left = d.drawn.left;
    d.block.style.width = d.drawn.width;
    d.tip.data = d.drawn.tip;
    this.card.requestUpdate();
  }
}
