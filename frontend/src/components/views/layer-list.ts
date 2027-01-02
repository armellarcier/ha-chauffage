import { html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import { errorText } from '../../common.ts';
import { TemplatePreview } from '../../controllers/template-preview.ts';
import { ChauffageView } from './view.ts';

// The form of a layer being added (`id` null) or edited
type Form = { id: string | null; name: string; condition: string; error?: string; confirm?: boolean };

// A schedule's layers, under the schedule on the panel's Schedules page, then "+ Add a layer": each
// is enabled, moved and edited here (canSetUp: a condition can read any entity)
export class ChauffageLayerList extends ChauffageView {
  static properties = {
    ...ChauffageView.properties,
    schedule: { attribute: false },
  };

  declare schedule: string;
  _form: Form | null = null;
  // The layer dragged: { id, row, others, from, to }
  _drag: any = null;
  // A rule with a schedule is true or false: what a layer's condition is
  _tried = new TemplatePreview(this, () => {
    const condition = this._form && this._source().editable ? this._form.condition : '';
    return condition.trim() ? [{ template: condition, schedule: this.schedule }] : [];
  });

  // Not while a layer is dragged: the redraw would move its row away
  shouldUpdate() {
    return !this._drag;
  }

  // Without Set up (an access level lowered), the form closes
  willUpdate() {
    if (!this._source().editable) this._form = null;
  }

  render() {
    const t = this._loc.t;
    const { editable } = this._source();
    const form = this._form;
    // From the weakest to the one that wins: each row overrides the rows above it
    return html`${repeat([...this._layers()].reverse(), (l) => l.id, (l) => (form && form.id === l.id ? this._formTemplate() : this._row(l)))}
      ${form && !form.id ? this._formTemplate() : nothing}
      ${editable && !(form && !form.id) ? html`<div class="layer-add"><button class="btn" data-act="layerlist-add" data-schedule=${this.schedule}
        @click=${() => this._open({ id: null, name: '', condition: '' })}>${t('layerAdd')}</button></div>` : nothing}${this._msg ? this._msgTemplate() : nothing}`;
  }

  _layers() {
    return this._source().layers(this.schedule);
  }

  _row(layer) {
    const t = this._loc.t;
    const src = this._source();
    const { editable } = src;
    // In a column of its own: the badges line up, whatever the length of the names
    const applies = src.layersApplying().includes(layer.id);
    const state = layer.enabled && this.schedule === src.activeSchedule()
      ? html`<span class=${`rule-state ${applies}`}>${t(applies ? 'layerApplies' : 'layerNotNow')}</span>` : nothing;
    const text = html`<span class="layer-name">${layer.name}</span>${layer.condition ? html`<span class="layer-cond">${layer.condition}</span>` : nothing}`;
    // No reordering while a layer is open: its form takes the place of its row
    return html`<div class=${`layer-row${layer.enabled ? '' : ' off'}`} data-schedule=${this.schedule} data-layer=${layer.id}>
      ${editable && !this._form ? html`<button class="layer-grip" title=${t('layerMove')} aria-label=${t('layerMove')}
        @pointerdown=${(e) => this._dragStart(e, layer.id)} @pointermove=${(e) => this._dragMove(e)} @pointerup=${() => this._dragEnd(true)}
        @pointercancel=${() => this._dragEnd(false)} @keydown=${(e) => this._moveByKey(e, layer.id)}><ha-icon icon="mdi:drag"></ha-icon></button>` : html`<span></span>`}
      ${editable ? html`<button class="layer-text" data-act="layerlist-edit" data-layer=${layer.id} title=${t('layerEdit')}
        @click=${() => this._open({ id: layer.id, name: layer.name, condition: layer.condition || '' })}>${text}</button>` : html`<div class="layer-text">${text}</div>`}
      <span class="layer-state">${state}</span>
      ${editable ? html`<button class="layer-switch" role="switch" aria-checked=${String(layer.enabled)} aria-label=${t('layerEnabled')} title=${t('layerEnabled')}
        data-act="layerlist-toggle" data-layer=${layer.id} @click=${() => this._send(this._layers().map((l) => (l.id === layer.id ? { ...l, enabled: !l.enabled } : l)))}></button>` : html`<span></span>`}
    </div>`;
  }

  _open(form: Form | null) {
    this._form = form;
    this._msg = '';
    this.requestUpdate();
  }

  _type(field: 'name' | 'condition', value: string) {
    this._form[field] = value;
    this._form.error = '';
    this.requestUpdate();
  }

  // The form of a layer; its condition is tried while it is typed
  _formTemplate() {
    const t = this._loc.t;
    const form = this._form;
    const typed = form.name.trim().toLocaleLowerCase();
    const taken = this._layers().some((l) => l.id !== form.id && l.name.toLocaleLowerCase() === typed);
    const problem = form.error || (taken ? t('layerNameTaken') : '');
    const tried = this._tried.shown;
    let result: any = nothing;
    if (tried && tried.data && tried.rules[0].template === form.condition) {
      const { results: [value], errors: [error] } = tried.data;
      const [cls, label] = value == null ? ['error', t('ruleError')] : value ? ['true', t('ruleTrue')] : ['false', t('ruleFalse')];
      result = html`<div class="rule-result"><span class=${`rule-state ${cls}`}>${label}</span>${error ? ` ${error}` : ''}</div>`;
    }
    // Deleting a layer asks first: its blocks go with it
    const remove = !form.id ? nothing
      : form.confirm ? html`<button class="btn" data-act="layerlist-remove-confirm" @click=${() => this._send(this._layers().filter((l) => l.id !== form.id))}>${t('layerRemoveConfirm')}</button>`
        : html`<button class="btn" data-act="layerlist-remove" @click=${() => { form.confirm = true; this.requestUpdate(); }}>${t('delete')}</button>`;
    return html`<div class="layer-form">
      <label>${t('layerName')} <input data-layer-name .value=${live(form.name)} @input=${(e) => this._type('name', e.target.value)}></label>
      <label>${t('layerCondition')}
        <textarea data-layer-condition rows="2" spellcheck="false" placeholder="{{ is_state('binary_sensor.office', 'on') }}"
          .value=${live(form.condition)} @input=${(e) => this._type('condition', e.target.value)}></textarea></label>
      ${result}
      ${problem ? html`<div class="rule-result error">${problem}</div>` : nothing}
      <div class="ed-actions start">${remove}
        <button class="btn" data-act="layerlist-cancel" @click=${() => this._open(null)}>${t('cancel')}</button>
        <button class="btn primary" data-act="layerlist-save" ?disabled=${!typed || taken} @click=${() => this._save()}>${t('save')}</button></div>
    </div>`;
  }

  // A new layer goes on top: it wins
  _save() {
    const { id, name, condition } = this._form;
    const fields = { name: name.trim(), condition: condition.trim() || null };
    return this._send(id ? this._layers().map((l) => (l.id === id ? { ...l, ...fields } : l)) : [{ ...fields, enabled: true }, ...this._layers()]);
  }

  // Sends the schedule's new layers; the form closes once they are accepted, and says why when they
  // are not
  async _send(layers) {
    try {
      await this._commands().setLayers(this.schedule, layers);
      this._form = null;
      this._msg = '';
    } catch (err) {
      const message = errorText(this._loc.t, err);
      if (this._form) this._form.error = message;
      else this._msg = message;
    }
    this.requestUpdate();
  }

  // ---------- order ----------
  // A layer is dragged by its handle, or moved with the arrow keys. The rows are drawn from the
  // last layer to the first: a row higher up is a layer further down the stack

  // `to`: its place in the stack, 0 is the top
  _move(id: string, to: number) {
    const layers = [...this._layers()];
    const from = layers.findIndex((l) => l.id === id);
    if (from === to || to < 0 || to >= layers.length) return;
    layers.splice(to, 0, ...layers.splice(from, 1));
    this._send(layers);
  }

  _moveByKey(e, id: string) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    this._move(id, this._layers().findIndex((l) => l.id === id) + (e.key === 'ArrowUp' ? 1 : -1));
  }

  _dragStart(e, id: string) {
    e.preventDefault();
    const grip = e.currentTarget;
    grip.setPointerCapture(e.pointerId);
    const row = grip.closest('.layer-row');
    const rows = [...this.querySelectorAll('.layer-row')];
    const from = rows.indexOf(row);
    row.classList.add('dragging');
    this._drag = { id, row, others: rows.filter((r) => r !== row), from, to: from };
  }

  _dragMove(e) {
    const d = this._drag;
    if (!d) return;
    const below = d.others.findIndex((r) => {
      const box = r.getBoundingClientRect();
      return e.clientY < (box.top + box.bottom) / 2;
    });
    d.to = below < 0 ? d.others.length : below;
    this._clearDrop();
    if (d.to === d.from) return;
    if (d.to < d.others.length) d.others[d.to].classList.add('drop-before');
    else d.others[d.others.length - 1].classList.add('drop-after');
  }

  _dragEnd(drop: boolean) {
    const d = this._drag;
    if (!d) return;
    this._drag = null;
    this._clearDrop();
    d.row.classList.remove('dragging');
    if (drop && d.to !== d.from) this._move(d.id, d.others.length - d.to);
    this.requestUpdate(); // what came during the drag
  }

  _clearDrop() {
    for (const el of this.querySelectorAll('.drop-before, .drop-after')) el.classList.remove('drop-before', 'drop-after');
  }
}
