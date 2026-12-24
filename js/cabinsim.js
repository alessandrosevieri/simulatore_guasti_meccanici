// Abitacolo: clima, alzacristalli e sterzo.
import { Drive } from './chassissim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), noise = a => (Math.random() - .5) * a;
export class CabinSim extends Drive {
  constructor(c, kind) { super(c); Object.assign(this, { kind, blow: 0, hot: .5, ac: false, flow: 0, Tout: 28, Tev: 28, lowP: 6, highP: 6, win: c.sim.cable ? .35 : 1, cmd: 0, amp: 0, wmove: 0, target: .5, wheelA: 0, rackA: 0, effort: 0 }); }
  step(dt) {
    const s = this.s; this.drive(dt, this.brake ? 7 : 0); if (this.kind === 'porta') { this.rpm = 0; this.wm = this.running && this.cmd && !s.motor ? s.cable ? 1.35 : this.wmove ? s.guide ? .45 : 1 : .15 : 0; }
    if (this.kind === 'clima') {                 // aria: ventola -> filtro -> evaporatore -> miscelazione
      const f = this.running ? [0, 120, 200, 290, 390][s.resistor && this.blow < 4 ? 0 : this.blow] * (s.filter ? .32 : 1) : 0; this.flow += (f - this.flow) * Math.min(1, dt * 2.5);
      const on = this.ac && this.running && this.flow > 20; const pl = on ? s.gas ? .7 : 2.1 : 6, ph = on ? s.gas ? 6.8 : 14.5 : 6; this.lowP += (pl - this.lowP) * dt * .8; this.highP += (ph - this.highP) * dt * .8;
      this.Tev += ((on ? s.gas ? 21 : 4 : 28) - this.Tev) * Math.min(1, dt * .5); this.mix = s.flap ? .7 : this.hot; const heat = this.Tev + (74 - this.Tev) * (s.heater ? .2 : .82); const T0 = this.Tout; this.Tout += (this.Tev + (heat - this.Tev) * this.mix - this.Tout) * Math.min(1, dt * .9); this.still = Math.abs(this.Tout - T0) / dt < .5;
    } else if (this.kind === 'porta') {
      let v = this.cmd * (s.guide ? .07 : .3); if (s.motor || !this.running) v = 0; const end = this.cmd > 0 && this.win >= 1 || this.cmd < 0 && this.win <= 0; this.amp = s.motor || !this.cmd || !this.running ? 0 : end ? 19 : (s.cable ? 1.6 : s.guide ? 14.5 : 5.2) + noise(.3); if (end) v = 0; if (end && this.cmd) { this.endT = (this.endT || 0) + dt; if (this.endT > .7) { this.cmd = 0; this.endT = 0; } } else this.endT = 0; if (s.motor && this.cmd) { this.endT2 = (this.endT2 || 0) + dt; if (this.endT2 > 2) this.cmd = this.endT2 = 0; } this.wmove = s.cable && this.cmd && this.running ? this.cmd : v * 3.3; if (s.cable) v = this.win > 0 ? -.9 : 0; this.win = clamp(this.win + v * dt, 0, 1);
    } else {
      if (this.sweep > 0) { this.sweep -= dt; this.target = .5 + .2 * Math.sin((3 - this.sweep) / 3 * 2 * Math.PI); if (this.sweep <= 0) this.target = .5; } const t = (this.target - .5) * 2 * 420, w0 = this.wheelA, stiff = s.eps ? .35 : 1; this.wheelA += clamp(t - this.wheelA, -420 * dt * stiff, 420 * dt * stiff); const pl = s.play ? 16 : 1.2, d = this.wheelA - this.rackA, r0 = this.rackA; if (d > pl) this.rackA = this.wheelA - pl; if (d < -pl) this.rackA = this.wheelA + pl;
      if (s.play && Math.abs(this.rackA - r0) > .3 && this.dirn !== Math.sign(this.rackA - r0)) { this.dirn = Math.sign(this.rackA - r0); this.clunk++; }
      const mv = Math.abs(this.wheelA - w0) > .02, base = (s.eps || !this.running ? 15 : 3) + (this.kmh < 5 ? 1.2 : 0), hard = s.joint ? 7.5 * Math.pow(Math.max(0, Math.cos(this.wheelA * Math.PI / 90)), 3) : 0; this.effort += ((mv ? base + hard : 0) - this.effort) * Math.min(1, dt * 8);
    }
  }
}
