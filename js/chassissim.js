// Fisica semplificata di freni, sospensioni e scarico.
import { EngineSim } from './sim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), noise = a => (Math.random() - .5) * a;

/* veicolo senza cambio: l'acceleratore dà una spinta, il motore gira di conseguenza */
export class Drive {
  constructor(c) { Object.assign(this, { fault: c, s: c.sim || {}, running: false, throttle: 0, kmh: 0, rpm: 0, t: 0, runTime: 0, idle: 820, T: 88, vib: 0, events: [], clunk: 0, diesel: false, fan: false }); }
  get v() { return this.kmh / 3.6; } get rpmNow() { return this.rpm + (this.rpm > 60 ? noise(6) : 0); }
  start() { this.running = true; this.runTime = 0; return true; } stop() { this.running = false; this.throttle = 0; }
  drive(dt, dec) { this.t += dt; if (this.running) this.runTime += dt; const v = this.v, a = (this.running && !this.neutral ? this.throttle * 4.2 * (1 - v / 52) : 0) - (v > .05 ? .12 + .0005 * v * v + (this.neutral ? 6 : 0) : 0) - dec; this.kmh = clamp((v + a * dt) * 3.6, 0, 170); if ((dec > 0 || this.neutral) && this.kmh < .6) this.kmh = 0; const g = this.kmh < 18 ? 95 : this.kmh < 38 ? 56 : this.kmh < 62 ? 38 : this.kmh < 92 ? 28 : 22, r = !this.running ? 0 : this.neutral ? 820 + this.throttle * 5000 : Math.max(820 + this.throttle * 1500, this.kmh * g); this.rpm += (r - this.rpm) * Math.min(1, dt * 4); if (this.rpm < 5 && !this.running) this.rpm = 0; this.vib = this.rpm > 60 ? 1 : 0; }
}

export class BrakeSim extends Drive {
  constructor(c) { super(c); Object.assign(this, { pedal: 0, ped: 0, hand: false, press: 0, Td: 20, Tb: 20, F: { fl: 0, fr: 0, rl: 0, rr: 0 }, pull: 0, dist: 0, last: 0, absOn: false, pumped: 0, decel: 0, w: { fl: 0, fr: 0, rl: 0, rr: 0 } }); }
  step(dt) {
    const s = this.s; this.ped += (this.pedal - this.ped) * Math.min(1, dt * 9);
    // aria o liquido in ebollizione: la prima parte della corsa non crea pressione
    const boil = s.wet && this.Td > 230 ? .55 : 0, dead = Math.max(s.air || 0, boil), x = clamp((this.ped - dead) / (1 - dead), 0, 1); this.press = x * 95 * (s.boost ?? 1);
    const mu = T => T < 350 ? 1 : clamp(1 - (T - 350) / 500, .35, 1), k = .062, p = this.press, F = this.F;
    F.fl = p * k * (s.padMu ?? 1) * mu(this.Td) * (s.seized ? .55 : 1) + (s.seized ? .45 : 0); F.fr = p * k * (s.padMu ?? 1) * mu(this.Tb); F.rl = p * k * .42 * (s.shoeMu ?? 1) * (s.oily ? .35 : 1); F.rr = p * k * .42 * (s.shoeMu ?? 1);
    if (this.hand) { F.rl += 1.7 * (s.cable ?? 1); F.rr += 1.7 * (s.cable ?? 1); }
    const moving = this.kmh > .5; if (moving && s.runout) { const w = 1 + s.runout * Math.sin(this.t * this.v / .31); F.fl *= w; F.fr *= w; }
    // aderenza: oltre circa 9 m/s² interviene l'ABS
    let tot = F.fl + F.fr + F.rl + F.rr; const lim = 11.2; this.absOn = moving && (tot > lim && !s.absOff || !!s.absLow && this.ped > .08 && this.kmh > 6 && this.kmh < 38); if (tot > lim) { const q = lim / tot * (s.absOff ? .8 : 1); for (const i in F) F[i] *= q; tot *= q; }
    if (this.absOn && Math.sin(this.t * 50) > 0) tot *= .8; this.decel = this.kmh > 0 ? tot / 1.25 : 0; const v0 = this.v; this.drive(dt, this.decel);
    if (this.ped > .1 && moving) { if (!this.braking) { this.braking = true; this.dist = 0; this.v0 = this.kmh; } this.dist += this.v * dt; } if (this.braking && (this.kmh === 0 || this.ped < .05)) { this.braking = false; if (this.kmh === 0 && this.v0 > 15) { this.last = this.dist; this.lastV = this.v0; } }
    this.pull = moving ? (F.fr - F.fl) / 2.5 : 0; const heat = (f, T) => T + (f * v0 * 9 - (T - 20) * (.012 + v0 * .0011) * 14) * dt * .55; this.Td = clamp(heat(F.fl, this.Td), 20, 780); this.Tb = clamp(heat(F.fr, this.Tb), 20, 780);
    if (s.seized || s.which === 'r') this.Td = Math.max(this.Td, this.Tb); for (const i in this.w) this.w[i] = i === s.deadSensor ? 0 : this.kmh * (this.absOn ? 1 - .12 * Math.random() : 1);
    this.shake = s.runout && this.ped > .1 ? this.v / 30 * s.runout : 0;
  }
}

/* sospensione: modello a un quarto di veicolo con molla, ammortizzatore e pneumatico */
export class SuspSim extends Drive {
  constructor(c) { super(c); Object.assign(this, { road: 'liscia', zs: 0, zu: 0, vs: 0, vu: 0, zr: 0, x: 0, bumpX: -1, pull: 0 }); const s = this.s; this.k = 22000 * (s.spring ?? 1); this.c = 1700 * (s.damper ?? 1); this.sag = s.spring ? .1 * (1 - s.spring) * 1.2 : 0; }
  profile(x) { if (this.road === 'dossi') { const q = (x + 6) % 24; return q < 2.4 ? .055 * Math.sin(Math.PI * q / 2.4) : 0; } if (this.road === 'sconnessa') return .009 * Math.sin(x * 2.1) + .007 * Math.sin(x * 3.7 + 1) + .005 * Math.sin(x * 7.3 + 2) + (Math.sin(x * .9) > .985 ? -.03 : 0); return .001 * Math.sin(x * 4); }
  push() { this.vs -= .9; }
  step(dt) { this.drive(dt, this.brake ? 6 : 0); const n = Math.ceil(dt / .001), h = dt / n; let j = 0;
    for (let i = 0; i < n; i++) { this.x += this.v * h; this.zr = this.kmh > .5 ? this.profile(this.x) : 0; const d = this.zs - this.zu, w = this.vs - this.vu, bump = d < -.075 ? (d + .075) * 160000 : d > .09 ? (d - .09) * 120000 : 0, fs = -this.k * d - this.c * (w < 0 ? .7 : 1.3) * w - bump, ft = -190000 * Math.max(this.zu - this.zr, -.02) - 250 * this.vu; const as = fs / 310, au = (ft - fs) / 42; this.vs += as * h; this.vu += au * h; this.zs += this.vs * h; this.zu += this.vu * h; j = Math.max(j, Math.abs(au)); }
    this.wheelY = clamp((this.zu - this.zs) * 10 + this.sag * 10, -.8, .9); this.bodyY = this.zs * 10 - this.sag * 10; this.jolt = j; this.pull = this.s.toe ? .5 * Math.min(1, this.kmh / 50) : 0; if (this.s.clunk && this.kmh > 4 && (this.s.clunk === 'soft' ? this.road === 'sconnessa' && j > 7 : j > 30) && this.t - (this.ct || 0) > .22) { this.ct = this.t; this.clunk++; } }
  get travel() { return (this.zs - this.zu) * 1000; }
}

export class ExhaustSim extends EngineSim {
  constructor(c, diesel) { super({ sim: {}, fuel: diesel ? 'diesel' : 'benzina' }); this.s = c.sim || {}; this.x = this.s; this.T = 70; this.Tpre = 20; this.Tpost = 20; this.events = []; this.clunk = 0; this.soot = this.s.soot || 28; if (this.s.clog) this.max *= .62; }
  step(dt) { super.step(dt); const r = this.rpm / 1000, on = this.rpm > 100, tp = on ? 260 + r * 85 + this.throttle * 90 : 20, eff = this.s.cat ?? 1; this.Tpre += (tp - this.Tpre) * Math.min(1, dt * .3); const po = on ? this.Tpre + (this.diesel ? 25 : 55) * eff - (eff < .5 ? 30 : 0) : 20; this.Tpost += (po - this.Tpost) * Math.min(1, dt * .28);
    if (this.s.clunk && on && this.t - (this.ct || 0) > .5 + Math.random() * .6 && (r < 1.1 || Math.random() < .3)) { this.ct = this.t; this.clunk++; } }
  get back() { return this.rpm < 100 ? 0 : (.9 + 1.15 * (this.rpm / 1000) ** 2 * .9) * (this.s.clog || 1) * (this.s.leak ? .7 : 1) + noise(.15); }           // kPa
  get dpf() { return this.rpm < 100 ? 0 : (.5 + 1.1 * (this.rpm / 1000) ** 1.6) * (.6 + this.soot / 45) * (this.s.sensor ? 0 : 1) + (this.s.sensor ? 25 : noise(.1)); }
  get lamPre() { if (this.rpm < 100 || this.Tpre < 200) return .45; const f = this.s.slow ? .22 : 1.1, w = Math.sin(this.t * f * 2 * Math.PI); return (this.s.leak ? .22 : .45) + (this.s.leak ? .12 : .37) * Math.tanh(w * (this.s.slow ? .9 : 3)) + noise(.03); }
  get lamPost() { if (this.rpm < 100 || this.Tpost < 200) return .45; return (this.s.cat ?? 1) < .5 ? .45 + .33 * Math.tanh(Math.sin(this.t * 1.05 * 2 * Math.PI - 1) * 2.4) + noise(.04) : .66 + .03 * Math.sin(this.t * .8) + noise(.02); }
}
