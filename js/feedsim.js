// Fisica semplificata di iniezione e sovralimentazione.
import { EngineSim } from './sim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), noise = a => (Math.random() - .5) * a;
export const CYCLE = { lento: 45, medio: 160, fermo: 0 };
export class InjSim extends EngineSim {
  constructor(c, kind) { super({ sim: {}, fuel: kind === 'cr' ? 'diesel' : 'benzina' }); Object.assign(this, { fault: c, s: c.sim || {}, kind, T: 88, cyc: 20, cs: 'lento', pLow: 0, railP: 0, pr: 0, events: [] }); }
  get target() { const l = clamp((this.rpm - this.idle) / 2800, 0, 1); return this.rpm < 60 ? 0 : this.kind === 'cr' ? 300 + 1300 * l : this.kind === 'gdi' ? 60 + 140 * l : 3.8; }
  step(dt) {
    super.step(dt); this.T = 88; const s = this.s, run = this.rpm > 60, k = 1 - Math.exp(-dt * 4); if (run) this.cyc = (this.cyc + CYCLE[this.cs] * dt) % 720;
    const load = clamp((this.rpm - this.idle) / 2800, 0, 1), low = run ? (this.kind === 'pfi' || this.kind === 'gdi' ? 3.8 : 4.5) * (s.pump ? .5 - .15 * load : 1) * (s.filt ? 1 - .5 * load : 1) : s.drip ? this.pLow * (1 - dt * .12) : this.pLow; this.pLow += (low - this.pLow) * k;
    const eff = s.hp ? .4 : s.ret ? .6 : s.reg ? .55 : s.filt ? 1 - .45 * load : 1; this.railP += ((this.kind === 'pfi' ? this.pLow : this.target * eff) - this.railP) * k; this.pr = this.kind === 'cr' ? .35 + .65 * this.railP / 1600 : this.kind === 'gdi' ? .35 + .65 * this.railP / 200 : this.pLow / 3.8; this.miss = (s.inj || s.crust) && Math.floor(this.t / 4) % 3 === 0;
    this.shownRail = s.sensor ? 280 : this.railP + (run ? noise(this.kind === 'cr' ? 8 : 1) : 0);
  }
  get phase4() { const a = this.cyc; return a < 180 ? 'Aspirazione' : a < 360 ? 'Compressione' : a < 540 ? 'Espansione' : 'Scarico'; }
}
/* motore al banco prova: il freno tiene fermi i giri scelti, l'acceleratore decide il carico */
export class BoostSim extends EngineSim {
  constructor(c, kind) { super({ sim: {}, fuel: kind === 'vgt' ? 'diesel' : 'benzina' }); Object.assign(this, { fault: c, s: c.sim || {}, kind, T: 88, set: 1500, boost: 0, nT: 0, wg: 0, vane: 0, byp: 1, q: 0, events: [], tm: 0 }); }
  step(dt) {
    this.t += dt; if (this.running) this.runTime += dt; this.T = 88; const s = this.s, th = this.throttle, r = this.running ? this.idle + (this.set - this.idle) * clamp(th * 6, 0, 1) : 0; this.rpm += (r - this.rpm) * (1 - Math.exp(-dt * 3)); if (!this.running && this.rpm < 15) this.rpm = 0; const x = this.rpm / 1000; let b = 0;
    if (this.kind === 'vol') { const slip = s.slip ? 1 - .6 * clamp((this.rpm - 1200) / 1800, 0, 1) : 1; this.byp = s.byp ? 1 : clamp(1.3 - th * 2.2, 0, 1); b = this.running ? .22 * x * slip * (1 - .92 * this.byp) : 0; if (s.slip) b *= .55; b = Math.min(b, .85); this.nT = this.rpm * 1.7 * slip / 1000; this.boost += (b - this.boost) * (1 - Math.exp(-dt * 9)); }
    else {
      const max = this.kind === 'vgt' ? 1.2 : 1.0; this.vane = this.kind !== 'vgt' ? 0 : s.stick ? .1 : s.noact ? .04 : clamp(this.vane + (th > .05 ? (max - this.boost) * (this.boost > max - .15 ? 6 : 1.2) : .3) * dt, .05, 1);          // 1 = palette chiuse
      const gas = x * (.12 + .88 * th), gain = this.kind === 'vgt' ? .38 + 1.1 * this.vane : 1.1, bleed = 1 - .71 * this.wg, target = this.running ? 200 * Math.pow(clamp(gas * gain * bleed / 2.73, 0, 1.6), .75) : 0; this.nT += (target - this.nT) * (1 - Math.exp(-dt * (this.running ? .9 : .5)));     // l'inerzia della girante dà il ritardo
      b = Math.pow(this.nT / 165, 2) * 1.05 * (s.leakA ? .18 : 1) * clamp(.35 + th, 0, 1); this.boost += (b - this.boost) * (1 - Math.exp(-dt * 6)); const w = this.kind !== 'wg' ? 0 : s.wg === 'open' ? 1 : s.wg === 'closed' ? 0 : clamp((this.boost - .88) / .14, 0, 1); this.wg += (w - this.wg) * (1 - Math.exp(-dt * 5)); this.boost = Math.min(this.boost, 1.75);
    }
    this.q = x * .75 * (.35 + .65 * th) * (1 + this.boost); this.Thot = 25 + 95 * this.boost; this.Tcold = 28 + 16 * this.boost; this.kw = this.rpm > 100 ? 135 * th * (1 + this.boost * .9) * this.rpm / 9549 : 0;
  }
}
