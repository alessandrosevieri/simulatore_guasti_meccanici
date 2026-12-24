// Fisica semplificata dei circuiti di raffreddamento e lubrificazione.
import { EngineSim, TIME_ACCEL } from './sim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), noise = a => (Math.random() - .5) * a;
export class CoolSim extends EngineSim {
  constructor(c) { super({ sim: {} }); this.fault = c; this.s = c.sim || {}; this.T = 60; this.Tlow = 30; this.press = 0; this.level = this.s.leak || this.s.air ? .45 : 1; this.drive = false; this.events = []; this.path = 'all'; }
  get opening() { return clamp((this.T - 87) / 10, 0, 1); }
  // il sensore interrotto fa credere al computer che il motore sia gelido
  get Tg() { return this.s.sensor ? -40 : this.T; }
  step(dt) {
    const T0 = this.T; super.step(dt); const x = this.rpm / 1000, s = this.s; this.fan = s.sensor ? this.running : s.fan ? false : T0 > 97 ? true : T0 < 92 ? false : this.fan;
    // aria sul radiatore: ventola, velocità dell'auto o quasi niente
    const air = Math.max(this.fan ? 1 : .07, this.drive && this.running ? 1.1 : 0), flow = this.running ? clamp(.45 + .3 * x, 0, 1.6) * (.4 + .6 * this.level) : .06, Q = this.running ? 2.2 + 3.6 * Math.max(0, x - .8) : 0;
    this.air = air; this.T = clamp(T0 + (Q - (.012 + .16 * flow * air * this.opening) * (T0 - 20)) / 22 * dt * TIME_ACCEL, 20, 135);
    const o = this.opening, tl = o < .03 ? 24 : this.T - 6 - 13 * Math.min(1, air + .15); this.Tlow += (tl - this.Tlow) * Math.min(1, dt * (o < .03 ? .05 : .5));
    const cap = s.cap ? .3 : 1.4, p = clamp((this.T - 55) / 40 * 1.4, 0, cap); this.press += (p - this.press) * dt; this.boil = this.T > 108 + this.press * 13; if (this.boil || s.cap && this.T > 98) this.level = Math.max(.15, this.level - dt * .012);
  }
}
export class OilSim extends EngineSim {
  constructor(c) { super({ sim: {} }); this.fault = c; this.s = c.sim || {}; this.T = 60; this.events = []; this.path = 'all'; this.p = 0; this.relOpen = 0; }
  step(dt) {
    super.step(dt); const x = this.rpm / 1000, s = this.s, visc = 1 + .9 * clamp((90 - this.T) / 70, 0, 1); let p = this.rpm < 60 ? 0 : (.75 + 1.5 * x) * visc; if (s.pick) p *= clamp(1.05 - Math.max(0, x - .9) * .42, .12, 1); const lim = 4.6;
    let open = s.relief === 'open' ? 1 : s.relief === 'closed' ? 0 : clamp((p - lim) / 2.5, 0, 1); if (s.relief === 'open') p *= .34; else if (s.relief !== 'closed') p = Math.min(p, lim + open * .3); else p = Math.min(p * (1 + .17 * x), 9.5); this.relOpen += ((this.rpm < 60 && s.relief !== 'open' ? 0 : open) - this.relOpen) * Math.min(1, dt * 6); this.p += (p - this.p) * Math.min(1, dt * 5);
  }
  get oil() { return this.p > .05 ? Math.max(0, this.p + noise(.04)) : 0; } get pHead() { return this.p * (this.s.gallery ? .1 : .48); }
}
