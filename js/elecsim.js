// Avviamento e ricarica: correnti e tensioni calcolate con la legge di Ohm sul circuito completo.
import { EngineSim } from './sim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export class StartSim extends EngineSim {
  constructor(c) { super({ sim: {} }); const s = c.sim || {}; Object.assign(this, { fault: c, s, T: 60, cranking: false, ct: 0, noInj: false, plunge: 0, wmot: 0, I: 0, events: [], clunk: 0, wm: 0, slow: false, path: 'all', E0: s.batt ? 11.9 : 12.65, Ri: s.batt ? .03 : .011, Rg: s.gnd ? .02 : .0008, V: s.batt ? 11.9 : 12.65 }); }
  start() { if (this.running || this.rpm > 60) return false; this.cranking = true; this.ct = 0; return true; }
  stop() { this.running = false; this.cranking = false; }
  step(dt) {
    const s = this.s; if (this.running) { super.step(dt); this.T = 60; this.crankSet(false, dt); this.V = 14.2; return; } this.t += dt; const k = this.slow ? .18 : 1, h = dt * k;
    if (this.cranking) this.ct += h; const pull = this.cranking && !s.relay && this.ct > .12; this.crankSet(pull, h); const contact = pull && this.plunge > .93 && !s.sol && !s.brush, eng = this.plunge > .6 && !s.free, kE = .037;
    const R = this.Ri + this.Rg + .0015 + .009, w = eng ? this.rpm : this.wmot, I = contact ? s.free ? 48 : Math.max(0, (this.E0 - kE * w) / R) : 0; this.I = I; this.V = this.E0 - (I + (pull ? 12 : this.cranking ? 1 : 0)) * this.Ri;
    if (contact && !s.free) { const net = I - (110 + .28 * this.rpm); this.rpm = Math.max(0, this.rpm + net * 2.6 * h); this.wmot = this.rpm; } else { this.rpm = Math.max(0, this.rpm - 500 * h); this.wmot = contact ? this.wmot + (420 - this.wmot) * h * 4 : this.wmot * (1 - Math.min(1, h * 4)); }
    this.crank += this.rpm * 6 * h; this.wm = contact ? s.free ? 1.6 : .35 + this.rpm / 400 : 0; if (this.rpm > 185 && this.ct > .75 && !this.noInj && this.V > 8) { this.running = true; this.cranking = false; this.runTime = 0; this.wm = 0; } if (this.cranking && this.ct > (this.noInj ? 14 : 4)) this.cranking = false;
  }
  crankSet(on, h) { const p = this.plunge; this.plunge = clamp(p + (on ? 9 : -9) * h, 0, 1); if (p < 1 && this.plunge === 1) this.clunk++; }
  get rpmNow() { return this.running ? super.rpmNow : this.rpm; }
}
export const LOADS = [12, 34, 88];                             // ampere: base, fari, tutto acceso
export class ChargeSim extends EngineSim {
  constructor(c) { super({ sim: {} }); Object.assign(this, { fault: c, s: c.sim || {}, T: 88, load: 0, V: 12.6, Valt: 12.6, Ialt: 0, Ib: 0, Il: 0, events: [], soc: 1, nA: 0, path: 'all' }); }
  step(dt) {
    super.step(dt); this.T = 88; const s = this.s, run = this.rpm > 300, E = 12.6, L = run ? LOADS[this.load] : s.drain ? .42 : .025, slip = s.belt ? 1 - .8 * clamp((this.load * .45 + .1), 0, 1) : 1; this.nA = this.rpm * 2.5 * slip;
    let cap = run && !s.brush ? 130 * (1 - Math.exp(-Math.max(0, this.nA - 900) / 1500)) * (s.diode ? .55 : 1) : 0; const Vt = s.reg ? 16.3 : 14.4, Rl = s.cable ? .032 : .0015, Rb = .05; let I = 0, V = E;
    // la corrente dell'alternatore copre i carichi e quello che avanza ricarica la batteria
    const want = Math.max(0, (Vt - E + L * Rb) / (Rb + Rl)); I = Math.min(cap, want); const Ib = I - L; V = E + Ib * (Ib > 0 ? Rb : .012); this.Ialt += (I - this.Ialt) * Math.min(1, dt * 5); this.Ib = this.Ialt - L; this.Il = L; this.V += (V - this.V) * Math.min(1, dt * 5); this.Valt = this.V + this.Ialt * Rl; this.lampBat = this.running && !(this.Ialt > 2);
    this.rip = this.Ialt > 1 ? (s.diode ? .9 : .05) : 0;
  }
  get scope() { const p = this.t * 5; return this.V + (this.s.diode ? -(Math.max(0, Math.sin(p)) ** 2) * this.rip * 1.4 : Math.abs(Math.sin(p * 3)) * .06 * (this.Ialt > 1 ? 1 : 0)); }
}
