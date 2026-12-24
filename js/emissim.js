// EGR e AdBlue: portate, temperature e ossidi di azoto semplificati.
import { EngineSim } from './sim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export class EmisSim extends EngineSim {
  constructor(c, kind) { super({ sim: {}, fuel: 'diesel' }); Object.assign(this, { fault: c, s: c.sim || {}, kind, T: 88, set: 0, events: [], egr: 0, nox1: 0, nox2: 0, Tg: 0, Tegr: 25, dose: 0, pAd: 0, eff: 0, maf: 0, smoky: 0, Tscr: 25 }); }
  // tre condizioni di guida: minimo, medio carico, pieno carico
  step(dt) {
    const s = this.s; this.t += dt; if (this.running) this.runTime += dt; this.T = 88; const L = [.06, .45, 1][this.set], N = [800, 2000, 3500][this.set], r = this.running ? N + this.throttle * 400 : 0; this.rpm += (r - this.rpm) * (1 - Math.exp(-dt * 2.5)); if (!this.running && this.rpm < 15) this.rpm = 0; const run = this.rpm > 60, k = 1 - Math.exp(-dt * 2);
    const want = !run ? 0 : [.38, .32, 0][this.set], e = s.open ? .41 : s.closed ? 0 : want; this.egr += (e - this.egr) * (1 - Math.exp(-dt * 4)); const air = run ? N / 3500 * 640 * (.45 + .55 * L) * (1 - this.egr * .55) : 0; this.maf += (air * (s.maf ? .64 : 1) - this.maf) * k; this.Tcomb = run ? 1500 + 700 * L - this.egr * 900 : 25;
    this.nox1 += ((run ? 90 + 900 * Math.pow(L, .8) * Math.max(.12, 1 - this.egr * 2.1) * (this.kind === 'scr' ? .8 : 1) : 0) - this.nox1) * k; this.Tex = run ? 180 + 380 * L : 25; this.Tegr += ((run ? s.clog ? this.Tex * .76 : 95 + (this.Tex - 95) * .16 : 25) - this.Tegr) * k * .5; this.kw = run ? 96 * L * (N / 3500) * (s.open ? .72 : 1) * (s.maf ? .68 : 1) : 0;
    this.Tscr += ((run ? this.Tex * .82 : 25) - this.Tscr) * dt * .4; const hot = this.Tscr > 160; this.pAd += ((run ? s.heat ? 0 : s.pump ? 1.3 : 5 : 0) - this.pAd) * k; this.dose = run && hot && !s.heat ? this.nox1 / 500 * (s.inj ? .2 : 1) * (s.pump ? .25 : 1) : 0; const eff = !run || !hot ? 0 : s.inj ? .31 : s.pump ? .24 : s.qual ? .46 : s.heat ? 0 : .94; this.eff += (eff - this.eff) * k; this.nox2 = this.nox1 * (1 - this.eff);
  }
}
