export class Sound {
  constructor() { this.on = true; this.ctx = null; this.node = null; }
  async start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)(); await this.ctx.audioWorklet.addModule(new URL('./engine-worklet.js', import.meta.url));
      this.node = new AudioWorkletNode(this.ctx, 'engine-voice', { outputChannelCount: [1] }); const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 7000; this.node.connect(f).connect(this.ctx.destination);
    } catch (e) { this.node = null; }        // senza audio il simulatore funziona lo stesso
  }
  chassis(m, s, d) {
    const v = m.kmh || 0, ch = m.F || m.road !== undefined;
    return { ev: m.ev || 0, evl: m.evl || 0, wm: m.wm || 0, leak: d.leak || 0, shield: s.shield ? Math.exp(-(((m.rpm - 2000) / 260) ** 2)) : 0, road: m.flow !== undefined ? m.flow / 390 * .8 : ch ? Math.min(1, v / 130) * (m.road === 'sconnessa' ? 1.8 : 1) : 0, scr: s.scrape && m.ped > .06 && v > 1 ? s.scrape * Math.min(1, .3 + m.ped) : 0,
      hum: s.hum ? Math.min(1, v / 55) : 0, humf: 45 + v * 2.4, click: s.click && v > 1 && v < 32 ? .8 + v * .22 : 0, clunk: m.clunk || 0, soft: s.clunk === 'soft' ? 1 : 0 };
  }
  update(sim, fault, order, view) {
    if (!this.node) return; const s = fault.snd || {}, quiet = view === 'car' || view === 'tail' ? .45 : view === 'cabin' && !sim.wm ? .4 : .75;
    this.node.port.postMessage({ rpm: sim.hev && sim.rpm < 850 ? 0 : sim.rpm, load: sim.throttle, gain: this.on ? quiet : 0, order, diesel: sim.diesel, miss: fault.sim.misfireCyl || 0, bad: fault.cyl || 0,
      tick: s.tick || 0, lifters: (s.lifters || 0) * Math.max(0, 1 - sim.runTime / 45), knock: s.knock || 0, rough: s.rough || 0, whir: s.whir || 0, squeal: s.squeal || 0, clatter: s.clatter || 0, rattle: s.rattle || 0,
      nin: sim.nIn || 0, nout: sim.nOut || 0, whine: s.whine || 0, bear: s.bear || 0, tooth: s.tooth && sim.gear === fault.sim.knock ? 1 : 0, grind: sim.grind > 0 ? 1 : 0,
      ...this.chassis(sim, fault.sim || {}, s) });
  }
}
