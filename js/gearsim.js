// Dinamica semplificata di motore, frizione, cambio e veicolo su banco a rulli (unità SI).
import { RATIOS, FINAL, AUTO_FINAL } from './gearbox3d.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), noise = a => (Math.random() - .5) * a, RPM = 30 / Math.PI, RW = .31;

export class GearSim {
  constructor(c, kind, diesel) {
    Object.assign(this, { fault: c, s: c.sim || {}, kind, diesel, idle: diesel ? 800 : 820, max: diesel ? 4400 : 6000, Tmax: diesel ? 300 : 190 });
    Object.assign(this, { running: false, we: 0, wi: 0, v: 0, throttle: 0, brake: false, clutchPedal: 0, open: 0, gear: 0, sel: kind === 'manual' ? 'N' : 'P', shiftT: 0, T: 20, Toil: 20, t: 0, runTime: 0, grind: 0, k: 0, lock: false, ratio: kind === 'cvt' ? 2.45 : 1, slipP: 0, popT: 0, events: [], press: 0, fan: false });
    this.final = kind === 'auto' ? AUTO_FINAL : kind === 'cvt' ? 4.6 : FINAL;
  }
  get rpm() { return this.we * RPM; } get rpmNow() { return this.rpm < 60 ? this.rpm : this.rpm + noise(5); }
  get kmh() { return this.v * 3.6; } get nOut() { return this.v / RW * this.final * RPM; }
  get nIn() { return this.wi * RPM; }
  get nIn2() { return this.kind === 'dct' && this.pre ? this.nOut * RATIOS.dct[this.pre - 1] : 0; }
  get slip() { return this.running && this.gear && this.v > .4 ? this.rpm - this.nOut * this.curRatio : 0; }
  get curRatio() { return this.kind === 'cvt' ? this.ratio : this.gear ? RATIOS[this.kind][this.gear - 1] : 0; }
  get vib() { return this.rpm < 60 ? 0 : 1 + this.rpm / 6000 + (this.s.knock === this.gear && this.gear ? 2 : 0) + noise(.1); }
  start() { if (this.kind === 'manual' && this.gear && this.open < .9) { this.events.push('start-gear'); return false; } if (this.kind !== 'manual' && !'PN'.includes(this.sel)) this.select('P'); this.running = true; this.runTime = 0; this.we = 30; return true; }
  stop() { this.running = false; this.throttle = 0; }

  /* manuale: q = 'N' o 1..5; automatici: P R N D */
  select(q) {
    if (this.kind !== 'manual') { if (q !== 'D' && q !== 'N' && this.v > 1) { this.events.push('stop-first'); return; } this.sel = q; if (q !== 'D') { this.gear = 0; this.k = 0; this.pre = 0; this.lock = false; } return; }
    if (q === 'N') { this.gear = 0; this.sel = 'N'; return; }
    if (this.running && this.open < .9) { this.grind = .5; this.events.push('no-clutch'); return; }
    if (this.running && this.s.drag && !this.gear) { this.grind = .9; this.events.push('drag'); if (Math.random() < .5) return; }
    if (this.s.synchro === q && this.running) { this.grind = .9; this.events.push('synchro'); if (Math.random() < .55) return; }
    this.gear = q; this.sel = q; this.popT = 0;
  }
  /* scelta automatica del rapporto */
  auto(dt) {
    if (this.sel !== 'D') return; const R = RATIOS[this.kind], n = R.length; this.shiftT -= dt;
    if (!this.gear) { this.gear = 1; this.k = 1; this.shiftT = .6; }
    if (this.kind === 'cvt') return;
    const ni = this.nOut * R[this.gear - 1], up = (this.diesel ? 1650 : 1900) + this.throttle * (this.diesel ? 2100 : 3400), dn = 1050 + this.throttle * 900;
    if (this.shiftT <= 0) { const g = ni > up && this.gear < n ? this.gear + 1 : ni < dn && this.gear > 1 ? this.gear - 1 : 0; if (g) { this.pre = g; this.gear = g; this.shiftT = this.s.harsh ? 1.6 : 1.1; this.swap = this.s.harsh ? .8 : .35; } }
    if (this.kind === 'dct') { this.k = 2 - this.gear % 2; if (this.shiftT < .4) this.pre = this.gear < n && this.throttle > .05 || this.gear === 1 ? Math.min(n, this.gear + 1) : this.gear - 1; }
    this.swap = Math.max(0, (this.swap || 0) - dt);
  }
  step(dt) { this.t += dt; this.grind = Math.max(0, this.grind - dt); if (this.running) this.runTime += dt; this.open += (this.clutchPedal - this.open) * Math.min(1, dt * 7);
    if (this.kind !== 'manual') this.auto(dt); const n = Math.ceil(dt / .002), h = dt / n; let Q = 0; for (let i = 0; i < n; i++) Q += this.sub(h); this.slipP += (Q / dt - this.slipP) * Math.min(1, dt * 3);
    const A = 12; this.Toil = clamp(this.Toil + ((this.running ? .9 + this.rpm / 4000 : 0) + this.slipP / 1000 * .5 - .034 * (this.Toil - 20) * (this.running ? 1 : .3)) / 11 * dt * A, 20, 160); this.T = clamp(this.T + (this.running ? (92 - this.T) * .035 : (20 - this.T) * .004) * dt * 1, 20, 100);
    const line = { dct: 9 + this.throttle * 9, auto: 5 + this.throttle * 9, cvt: 18 + this.throttle * 34 }[this.kind] || 0; this.press = this.rpm < 300 ? 0 : line * (this.s.press ?? 1) + noise(line * .015);
    if (this.s.pop === this.gear && this.gear && this.throttle < .05 && this.v > 4) { this.popT += dt; if (this.popT > 1.6) { this.gear = 0; this.sel = 'N'; this.events.push('pop'); } } else this.popT = 0;
  }
  sub(h) {
    const we = this.we, rpm = we * RPM, k = this.kind, i = this.curRatio, G = i * this.final;
    let te = 0; if (this.running) { const x = this.diesel ? (rpm - 2100) / 3400 : (rpm - 3600) / 4600, full = this.Tmax * Math.max(.25, 1 - x * x); const gov = clamp((this.idle * Math.PI / 30 - we) * .05 + .1, 0, 1); te = full * Math.max(rpm < this.max ? this.throttle : 0, gov * (rpm < this.idle + 60 ? 1 : 0)) - 10 - .0045 * rpm; } else te = we > 0 ? -45 : 0;
    const wGear = G ? this.v / RW * G : 0; let tc = 0, tw = 0, slipW = 0; const cp = c => { const d = we - wGear; const T = c * Math.tanh(d / 9); slipW = Math.abs(T * d); return T; };
    if (k === 'manual') { const eng = Math.max(1 - this.open * 1.06, this.s.drag ? .03 : 0), cap = this.Tmax * 1.7 * (this.s.clutch ?? 1) * clamp(eng, 0, 1); if (G) { tc = cp(cap); tw = tc; this.wi = wGear; } else this.wi += (we * (eng > .02 ? 1 : .0) - this.wi) * h * (eng > .02 ? 30 : 1.5); }
    else if (G) {
      const over = we - wGear, sr = clamp(wGear / Math.max(we, 1), 0, 1.1);
      if (k === 'auto') { const bad = this.s.packGears?.includes(this.gear); this.lock = !this.s.noLock && this.gear >= 3 && this.v > 9 && this.shiftT < .5; const pump = Math.sign(over || 1) * .0025 * we * we * Math.min(1, Math.sqrt(Math.abs(1 - sr)) * 1.25), tr = sr < .88 ? 2.1 - 1.25 * sr : 1; tc = pump; tw = pump * tr; slipW = Math.abs(pump * over) * .4; if (this.lock) { const c = cp(this.Tmax * 1.4 * (this.s.press ? .22 : 1)); tc += c; tw += c; } if (bad || this.s.press) { const lim = this.Tmax * (bad ? .3 : .45); tc = clamp(tc, -lim, lim); tw = clamp(tw, -lim, lim); this.wi += (we * .96 - this.wi) * h * 20; slipW = Math.abs(tc * over); } else this.wi = wGear; if (this.lock && !bad) this.wi = wGear; }
      else { const start = this.v < 5 ? clamp((rpm - this.idle - 20) * .22 + 9, 0, 400) : 400; let c = Math.min(start, this.Tmax * 1.7); if (this.swap > 0) c = Math.min(c, this.Tmax * .8); if (k === 'dct' && this.s.k1 && this.k === 1) c = Math.min(c, this.Tmax * this.s.k1); if (k === 'dct' && this.s.press) c = Math.min(c, this.Tmax * .75); if (this.s.belt) c = Math.min(c, this.Tmax * this.s.belt); tc = cp(c); tw = tc; this.wi = k === 'cvt' && this.s.belt ? this.wi + (we - this.wi) * h * 20 : wGear; }
      if (k === 'cvt') { const want = (1350 + this.throttle * (this.max - 2300)) / RPM, t = clamp(want / Math.max(this.v / RW * this.final, .1), RATIOS.cvt[1], RATIOS.cvt[0]); this.ratio += ((this.s.stuck || t) - this.ratio) * h * 1.6; }
    } else this.wi += ((this.kind === 'auto' || this.sel !== 'P' ? we : we) - this.wi) * h * 8;
    this.we = Math.max(0, we + (te - tc) / .19 * h); if (!this.running && this.we < 2) this.we = 0;
    if (k === 'manual' && this.running && this.runTime > 1 && rpm < 380) { this.running = false; this.throttle = 0; this.events.push('stall'); }
    const drag = this.v > .02 ? 140 + .42 * this.v * this.v : 0, br = this.brake || this.sel === 'P' && k !== 'manual' ? 6500 : 0, acc = (tw * G * .93 / RW - drag) / 1300, nv = this.v + acc * h; this.v = Math.max(0, br ? nv - Math.min(nv, br / 1300 * h) : nv); return slipW * h;
  }
}
