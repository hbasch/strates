// Faux Supabase pour tester en local : les onglets du même navigateur se parlent via BroadcastChannel.
class Canal {
  constructor(nom, cfg) {
    this.bc = new BroadcastChannel('faux-' + nom);
    this.key = cfg.config.presence.key; this.ecouteurs = []; this.presences = {};
    this.bc.onmessage = e => this.recu(e.data);
  }
  on(type, filtre, cb) { this.ecouteurs.push({ type, event: filtre.event, cb }); return this; }
  subscribe(cb) { setTimeout(() => { cb('SUBSCRIBED'); this.bc.postMessage({ t: 'hello' }); }, 50); return this; }
  presenceState() { return Object.fromEntries(Object.entries(this.presences).map(([k, m]) => [k, [m]])); }
  async track(meta) { this.meta = meta; this.presences[this.key] = meta; this.bc.postMessage({ t: 'pres', key: this.key, meta }); this.sync(); }
  sync() { this.ecouteurs.filter(e => e.type === 'presence').forEach(e => e.cb()); }
  livrer(event, payload) { this.ecouteurs.filter(e => e.type === 'broadcast' && e.event === event).forEach(e => e.cb({ payload })); }
  send({ event, payload }) { this.bc.postMessage({ t: 'bc', event, payload }); this.livrer(event, payload); }
  recu(d) {
    if (d.t === 'pres') { this.presences[d.key] = d.meta; this.sync(); }
    else if (d.t === 'hello' && this.meta) this.bc.postMessage({ t: 'pres', key: this.key, meta: this.meta });
    else if (d.t === 'bye') { delete this.presences[d.key]; this.sync(); }
    else if (d.t === 'bc') this.livrer(d.event, d.payload);
  }
  fermer() { this.bc.postMessage({ t: 'bye', key: this.key }); this.bc.close(); }
}
export const createClient = () => ({ channel: (n, c) => new Canal(n, c), removeChannel: c => c.fermer() });
