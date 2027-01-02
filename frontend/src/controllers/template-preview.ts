import type { ReactiveController, ReactiveControllerHost } from 'lit';

export type TriedRule = { template: string; schedule: string | null };
type Preview = { rules: TriedRule[]; data: any; unsub?: Promise<() => void> };

// Templates tried by the integration while they are typed (chauffage/rules/preview, canSetUp: a
// template can read any entity), again whenever their entities change; a new try once they are
// edited, after a short pause in the typing. The host draws again with each answer.
export class TemplatePreview implements ReactiveController {
  host: ReactiveControllerHost & { hass: any };
  // The rules to try now, [] for none
  rules: () => TriedRule[];
  // How long a pause in the typing lasts before the templates are tried, in ms
  delay = 400;
  // The last try answered, kept while the next one starts: rules unchanged still show it
  shown: Preview | null = null;
  private running: Preview | null = null;
  private key: string | null = null;
  private timer: any;

  constructor(host: ReactiveControllerHost & { hass: any }, rules: () => TriedRule[]) {
    this.host = host;
    this.rules = rules;
    host.addController(this);
  }

  hostDisconnected() {
    clearTimeout(this.timer);
    this.close();
    this.key = null;
  }

  hostUpdated() {
    this.sync();
  }

  // Tries the rules again at the next sync, even unchanged
  again() {
    this.key = null;
  }

  sync() {
    const hass = this.host.hass;
    if (!hass) return;
    const rules = hass.connection ? this.rules() : [];
    const key = JSON.stringify(rules);
    if (key === this.key) return;
    this.key = key;
    clearTimeout(this.timer);
    this.close();
    if (!rules.length) return;
    this.timer = setTimeout(() => {
      const sub: Preview = { rules, data: null };
      this.running = sub;
      sub.unsub = hass.connection.subscribeMessage((data) => {
        if (this.running !== sub) return;
        sub.data = data;
        this.shown = sub;
        this.host.requestUpdate();
      }, { type: 'chauffage/rules/preview', rules });
      sub.unsub.catch(() => {});
    }, this.delay);
  }

  private close() {
    if (!this.running) return;
    this.running.unsub.then((unsub) => unsub()).catch(() => {});
    this.running = null;
  }
}
