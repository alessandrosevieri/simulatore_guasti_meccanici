// Differenziale e trazione integrale: ogni ruota ha la sua aderenza e la sua velocità.
import { Drive } from './chassissim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), R = .31;
export class TransSim extends Drive {
  constructor(c, kind) { super(c); Object.assign(this, { kind, awd: kind === 'awd', scen: 'dritto', w: [0, 0, 0, 0], F: [0, 0, 0, 0], lock: 0, Tc: 0, Tj: 42, x: 0, dT: 0 }); }
  step(dt) {
    const s = this.s, awd = this.awd, sc = this.scen, h = .002, n = Math.max(1, Math.round(dt / h)); this.t += dt; if (this.running) this.runTime += dt; let v = this.v; const thr = this.running ? this.throttle : 0, T0 = thr * (awd ? 1500 : 1300) * (1 - v / 55), N = awd ? [3600, 3600, 3000, 3000] : [3300, 3300];
    // aderenza di ogni ruota e percorso in curva: quella esterna fa più strada
    const mu = awd ? sc === 'neve' ? [.12, .12, .55, .55] : [1, 1, 1, 1] : sc === 'neve' ? [.08, 1] : [1, 1], turn = sc === 'curva' ? .13 : 0, path = awd ? [1 - turn, 1 + turn, 1 - turn * 1.25, 1 + turn * .9] : [1 - turn, 1 + turn], rad = i => s.tyre && i > 1 ? R * .975 : R, w = [...this.w]; let lockM = 0, tc = 0, F = [0, 0, 0, 0];
    const vmax = sc === 'curva' ? 8 : 99;
    for (let k = 0; k < n; k++) {
      const cw = (w[0] + w[1]) / 2, T = T0 * clamp((70 + v * 1.5 - cw) / 25, 0, 1), Tw = awd ? [0, 0, 0, 0] : [T / 2, T / 2];
      if (awd) { const cf = (w[0] + w[1]) / 2, cr = (w[2] + w[3]) / 2, cap = s.pump ? 0 : s.filt ? 260 : 900, act = clamp(Math.abs(cf - cr) * .35 + thr * .5, 0, 1), t = clamp((cf - cr) * 160, -cap * act, cap * act); tc = t; Tw[0] = Tw[1] = (T - t) / 2; Tw[2] = Tw[3] = t / 2; }
      else if (this.kind === 'lsd') { const cap = (s.worn ? 9 : 55) + (s.worn ? .03 : .42) * T, t = clamp((w[0] - w[1]) * 220, -cap, cap); lockM = t; Tw[0] -= t; Tw[1] += t; }
      let sum = 0; for (let i = 0; i < Tw.length; i++) { const slip = w[i] * rad(i) - v * path[i], f = mu[i] * N[i] * clamp(slip / (.25 + v * .05), -1, 1) * (Math.abs(slip) > 2 ? .82 : 1); F[i] = f; w[i] += (Tw[i] - f * R - w[i] * .03) / 1.3 * h; if (w[i] < 0) w[i] = 0; sum += f; }
      v = Math.max(0, v + (sum - (v > .03 ? 140 + .5 * v * v : 0) - Math.max(0, v - vmax) * 9000 - (this.brake ? 7000 * Math.min(1, v) : 0)) / 1450 * h);
    }
    this.w = w; this.F = F; this.kmh = v * 3.6; if (this.kmh < .3 && thr < .02) { this.kmh = 0; this.w = this.w.map(q => q * Math.max(0, 1 - dt * 5)); } this.lock = lockM; this.Tc = tc; this.x += v * dt; const cf = (w[0] + w[1]) / 2; this.wp = (awd ? cf : cf) * 3.4; const mism = awd ? Math.abs((w[0] + w[1]) / 2 - (w[2] + w[3]) / 2) * Math.abs(tc) : 0; this.Tj += ((42 + Math.min(90, mism * .12)) + (s.tyre && v > 8 ? 78 : 0) - this.Tj) * dt * .15;
    const g = this.kmh < 18 ? 95 : this.kmh < 38 ? 56 : 38, rr = this.running ? Math.max(820 + this.throttle * 900, Math.max(this.kmh, cf * R * 3.6) * g) : 0; this.rpm += (Math.min(rr, 5600) - this.rpm) * Math.min(1, dt * 4); if (this.rpm < 5 && !this.running) this.rpm = 0;
    const d = thr > .1 ? 1 : 0; if (s.lash && d !== this.ld && v > .5) this.clunk++; this.ld = d; const dw = Math.abs(w[0] - w[1]); if ((s.spid || s.chatter) && dw > 1 && v > .6 && this.t - (this.lt || 0) > (s.chatter ? .09 : .22)) { this.lt = this.t; this.clunk++; }
  }
}
