// Veicolo elettrico e ibrido: flussi di energia, frenata rigenerativa e scarica dei condensatori.
import { Drive } from './chassissim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), noise = a => (Math.random() - .5) * a;
export const RHO = .4;                                        // denti solare / denti corona
export class HvSim extends Drive {
  constructor(c, kind) { super(c); const hev = kind === 'hev'; Object.assign(this, { kind, hev, pedal: 0, ped: 0, soc: hev ? 55 : 62, V0: hev ? 220 : 380, V: 0, I: 0, P: 0, Preg: 0, Pf: 0, ice: 0, iceOn: false, wr: 0, wc: 0, ws: 0, nM: 0, charging: false, plug: false, Vc: hev ? 220 : 380, Tinv: 42, Tbat: 31, V12: c.sim?.aux ? 10.9 : 12.5, pre: 0, wait: 0, mode: '', events: [], clunk: 0, T: 60 }); this.Vc = 0; }
  // premere il pulsante di avviamento chiude i contattori, dopo la precarica dei condensatori
  start() { if (this.plug) return false; this.pre = .001; return true; }
  stop() { this.running = false; this.pre = 0; this.throttle = 0; }
  step(dt) {
    const s = this.s; this.t += dt; if (this.running) this.runTime += dt; const V = this.V0 * (.93 + .12 * this.soc / 100);
    if (this.pre > 0 && !this.running) { this.pre += dt; const dead = s.aux || s.lock; if (!dead && !s.pre) this.Vc += (V - this.Vc) * Math.min(1, dt * 4); if (!dead && this.pre > .15 && !this.k1) { this.k1 = true; this.clunk++; } if (this.pre > 1.2) { if (dead || s.pre) { this.pre = 0; this.k1 = false; this.events.push('noready'); } else { this.running = true; this.runTime = 0; this.k1 = false; this.clunk++; } } }
    if (this.charging && !this.plug) this.Vc += (V - this.Vc) * Math.min(1, dt * 4); else if (!this.running && !(this.pre > 0)) this.Vc *= Math.exp(-dt * (this.waiting ? .62 : .004));       // i condensatori si scaricano lentamente
    this.ped += (this.pedal - this.ped) * Math.min(1, dt * 9); const v = this.v, max = this.hev ? 60 : 110, derate = s.pump && this.Tinv > 90 || s.cell && this.soc < 30 ? .35 : 1, want = this.running && !this.charging ? this.throttle * max * derate : 0;
    // ibrido: il motore a benzina parte quando serve potenza o la batteria è bassa
    if (this.hev) { const need = want > 22 || this.kmh > 55 || this.soc < 42; this.iceOn = this.running && (this.iceOn ? want > 12 || this.kmh > 48 || this.soc < 50 : need); const wc = this.iceOn ? 1300 + 2600 * this.throttle : 0; this.wc += (wc - this.wc) * Math.min(1, dt * 2.5); this.ice = this.wc > 500 ? Math.min(46, 9 + want * .75) : 0; }
    const m = this.hev ? 1400 : 1650, F = want * 1000 / Math.max(v, 6), drag = v > .05 ? 150 + .42 * v * v : 0, bF = this.ped * m * 8.5, regMax = this.running && !this.charging && this.soc < 97 && v > 1.8 ? (this.hev ? 22 : 60) * 1000 / Math.max(v, 5) : 0, lift = this.running && this.throttle < .02 && v > 3 ? m * .35 : 0, reg = Math.min(regMax, Math.max(bF, lift)); this.kmh = Math.min(150, Math.max(0, v + (F - drag - Math.max(bF, lift)) / m * dt) * 3.6); if (this.kmh < .4 && this.throttle < .02) this.kmh = 0;
    this.Preg = reg * v / 1000 * .85; this.Pf = Math.max(0, bF - reg) * v / 1000; const gen = this.hev && this.ice ? Math.max(0, this.ice - want * .8) : 0; this.Pgen = gen; const aux = this.running ? .6 : 0; let P = this.running ? want - (this.hev ? Math.min(want, this.ice) : 0) + aux - this.Preg - gen : 0; if (this.charging) P = -7; this.P = P; this.soc = clamp(this.soc - P * dt / (this.hev ? 28 : 160) * (s.cell ? 1.6 : 1), 5, 100);
    const Vb = V - P * 1000 / V * (s.cell ? .3 : .08); this.V = this.running || this.charging ? Vb : 0; this.I = this.running || this.charging ? P * 1000 / Vb : 0; if (this.running) this.Vc = Vb;
    this.wr = v / .31 * 9.55 * (this.hev ? 3.3 : 9.2); this.nM = this.wr; this.ws = this.hev ? ((1 + RHO) * this.wc - this.wr) / RHO : 0; this.rpm = this.hev ? this.wc : 0; this.diesel = false;
    const load = Math.abs(P) / max; this.Tinv += ((this.running ? 42 + load * 38 + (s.pump ? 62 : 0) : 30) - this.Tinv) * dt * .25; this.Tbat += ((this.running ? 31 + load * 8 + (s.fan ? 20 : 0) : 28) - this.Tbat) * dt * .2; const v12 = s.aux ? 10.9 : this.running ? s.dcdc ? 11.7 : 14.2 : 12.5; this.V12 += (v12 - this.V12) * Math.min(1, dt * 2);
    this.jerk = s.reso && this.running && this.throttle > .05 ? Math.sin(this.t * 19) : 0; if (this.jerk) this.kmh = Math.max(0, this.kmh + this.jerk * .25);
    this.mode = !this.running ? this.charging ? 'In ricarica' : this.plug ? '' : 'Spento' : this.Preg > .8 ? 'Frenata rigenerativa' : this.hev ? this.wc > 500 ? gen > 3 ? 'Benzina: guida e ricarica' : 'Benzina ed elettrico' : want > .5 ? 'Trazione elettrica' : 'Pronto (READY)' : want > .5 ? 'Trazione elettrica' : 'Pronto (READY)'; this.ev = this.running && this.kmh > .5 ? this.kmh : 0; this.evl = Math.min(1, (want + this.Preg) / max);
  }
  get rpmNow() { return this.rpm; }
}
