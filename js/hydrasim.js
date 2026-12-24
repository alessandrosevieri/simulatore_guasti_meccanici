// Fisica semplificata del circuito freni con ABS/ESP e della frizione.
import { Drive } from './chassissim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), noise = a => (Math.random() - .5) * a, RPM = 60 / (2 * Math.PI);
export const GRIP = { asciutto: 1, bagnato: .58, ghiaccio: .14 };
const N = [3900, 3900, 2100, 2100], KF = [58, 58, 28, 28], MASS = 1220, A = [0, 3];      // carichi, forza per bar, circuito A = ant. sx + post. dx
export class BrakeCircSim extends Drive {
  constructor(c) { super(c); Object.assign(this, { pedal: 0, ped: 0, stroke: 0, pA: 0, pB: 0, pc: [0, 0, 0, 0], qc: [0, 0, 0, 0], vi: [0, 0, 0, 0], vo: [0, 0, 0, 0], w: [0, 0, 0, 0], st: [0, 0, 0, 0], grip: 'asciutto', noAbs: false, pump: false, flow: 0, esp: 0, sink: 0, dist: 0, last: 0 }); }
  mu(s) { const m = GRIP[this.grip], x = Math.abs(s) / .13; return m * (x < 1 ? x * (2 - x) : 1 - .32 * Math.min(1, (x - 1) / 3)); }
  skid() { if (this.kmh > 25) this.esp = 2.6; }
  step(dt) {
    const s = this.s, p0 = this.ped; this.ped += (this.pedal - this.ped) * Math.min(1, dt * 10); this.sink = s.seal && this.ped > .1 ? Math.min(.5, this.sink + dt * .035) : 0;
    const dead = s.pipe ? .38 : 0, x = clamp((this.ped - dead) / (1 - dead), 0, 1); this.stroke = Math.min(1.25, this.ped * (s.pipe ? 1.25 : 1) + this.sink); const pm = x * 110 * (1 - this.sink * 1.1); this.pB = pm; this.pA = s.pipe ? 0 : pm; this.flow = clamp((this.ped - p0) / Math.max(dt, .001) * 1.2, -3, 3);
    const h = .002, n = Math.max(1, Math.round(dt / h)), pre = [...this.pc]; let absAny = false; this.pump = false; const broken = s.motor || s.valve || this.noAbs, espOn = this.esp > 0 && !broken; if (this.esp > 0) this.esp -= dt;
    // spinta del motore, se non si frena
    const acc = this.running && this.ped < .05 ? this.throttle * 4 : 0; let v = this.v;
    for (let k = 0; k < n; k++) {
      let F = 0; for (let i = 0; i < 4; i++) {
        const sup = A.includes(i) ? this.pA : this.pB; let w = this.w[i] / 3.6, slip = v > .4 ? (v - w) / v : 0, can = !broken && v > 1.4 && this.ped > .06;
        if (s.tone && i === 2 && v < 8 && v > 1.4 && this.ped > .08) { this.st[i] = Math.sin(this.t * 40) > 0 ? 1 : 2; can = false; absAny = true; }           // segnale falso: la centralina crede che la ruota si blocchi
        else if (can) { if (slip > .17) this.st[i] = 1; else if (this.st[i] === 1 && slip < .14) this.st[i] = 2; else if (this.st[i] === 2 && slip < .11) this.st[i] = 3; else if (this.st[i] === 3 && this.pc[i] >= sup - 2) this.st[i] = 0; if (this.st[i]) absAny = true; } else this.st[i] = 0;
        const st = this.st[i], yaw = espOn && i === 1; let tgt = sup, rate = st === 3 ? 420 : 900; if (st === 1) { tgt = 0; rate = 900; } if (st === 2) tgt = this.pc[i]; if (yaw) { tgt = Math.max(sup, 55); rate = 420; } if (s.valve && i === 1) tgt = 0; if (s.hose && i === 0 && sup < this.pc[i]) rate = 9; this.pc[i] += clamp(tgt - this.pc[i], -rate * h, rate * h); this.vi[i] = st === 1 || st === 2 ? 1 : 0; this.vo[i] = st === 1 ? 1 : 0;
        const Fb = this.pc[i] * KF[i], f = v > .05 ? this.mu(slip) * N[i] * Math.sign(slip || 1) : 0; w += ((f - Fb) / 34 + acc) * h; if (Fb < 1 && !acc) w += (v - w) * Math.min(1, h * 30); w = clamp(w, 0, v + 1.5); if (acc) w = v; this.w[i] = w * 3.6; F += Fb > 0 && slip > 0 ? Math.min(f, Math.max(Fb, f)) : 0;
      }
      v = Math.max(0, v + (acc - F / MASS - (v > .05 ? .12 + .0005 * v * v : 0)) * h); this.t += h;
    }
    if (v < .25 && (this.ped > .05 || this.pc[0] > 4)) { v = 0; this.w = [0, 0, 0, 0]; } this.absOn = absAny && v > .5; this.pump = this.absOn && !s.motor || espOn; for (let i = 0; i < 4; i++) this.qc[i] = (this.pc[i] - pre[i]) / Math.max(dt, .001);
    this.locked = v > 1.5 && this.w.some(q => q < 1); this.kmh = Math.min(v * 3.6, 150); if (this.running) this.runTime += dt; const g = this.kmh < 18 ? 95 : this.kmh < 38 ? 56 : this.kmh < 62 ? 38 : 28, r = this.running ? Math.max(820 + this.throttle * 1500, this.kmh * g) : 0; this.rpm += (r - this.rpm) * Math.min(1, dt * 4); if (this.rpm < 5 && !this.running) this.rpm = 0;
    if (this.ped > .1 && v > 0) { if (!this.br) { this.br = true; this.dist = 0; this.v0 = this.kmh; } this.dist += v * dt; } else if (this.br) { this.br = false; if (v === 0 && this.v0 > 15) { this.last = this.dist; this.lastV = this.v0; } }
  }
}
export class ClutchSim extends Drive {
  constructor(c) { super(c); Object.assign(this, { clutchPedal: 0, ped: 0, open: 0, trav: 0, we: 0, wd: 0, inG: false, ph: 0, flow: 0, slipT: 0, nd: 0, max: 6000 }); }
  start() { if (this.inG && this.open < .9) { this.events.push('start-gear'); return false; } this.running = true; this.runTime = 0; this.we = 30; return true; }
  gearIn(on) { if (on && this.running && this.open < .92 && !this.inG) { this.events.push(this.ped > .9 ? 'drag' : 'no-clutch'); this.grind = .6; if (this.ped < .9) return; } this.inG = on; if (on) this.v0 = 0; }
  get nIn() { return this.trav > .08 ? this.rpm : 0; }
  step(dt) {
    const s = this.s, p0 = this.ped; this.t += dt; if (this.running) this.runTime += dt; this.grind = Math.max(0, (this.grind || 0) - dt); this.ped += (this.clutchPedal - this.ped) * Math.min(1, dt * 12); this.flow = clamp((this.ped - p0) / Math.max(dt, .001), -3, 3) * 1.2;
    const eff = s.leak ? .5 : s.air ? .56 : s.diaph ? .8 : 1; this.trav = this.ped * eff; this.open = clamp((this.trav - .15) / .6, 0, 1); this.ph = this.trav * 30;
    const Tm = 260 * (s.greasy ? .28 : 1), jud = s.greasy ? 1 + .35 * Math.sin(this.t * 60) : 1, grip = Tm * Math.pow(1 - this.open, 1.6) * jud, h = .001, n = Math.max(1, Math.round(dt / h)), Jd = this.inG ? .72 : .012, R = 12.5 / .31; let we = this.we, wd = this.inG ? this.v * R : this.wd, sl = 0;
    for (let i = 0; i < n; i++) { const r = we * RPM, Te = this.running ? clamp((820 - r) * .35, 0, 55) + this.throttle * 165 * (r < 5800 ? 1 : 0) - 4 - r * .0045 : r > 3 ? -22 : 0, d = we - wd, Tc = clamp(d * (this.inG ? 60 : 9), -grip, grip); we = Math.max(0, we + (Te - Tc) / .16 * h); wd = Math.max(0, wd + (Tc - (this.inG ? 2.5 : .35) * Math.sign(wd)) / Jd * h); sl += Math.abs(Tc * d) * h; }
    this.we = we; this.wd = wd; this.slipT = clamp(this.slipT + sl / 900 - this.slipT * dt * .12, 0, 200); if (this.inG) this.kmh = wd / R * 3.6; else this.kmh = Math.max(0, this.kmh - dt * 14); this.rpm = we * RPM; this.nd = wd * RPM; if (this.running && this.rpm < 330 && this.runTime > .6) { this.running = false; this.throttle = 0; this.events.push('stall'); } if (!this.running && this.rpm < 12) { this.rpm = 0; this.we = 0; } this.clunk = 0; }
}
