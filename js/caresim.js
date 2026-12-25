// Accensione, prova su strada dell'assetto, piano dei tagliandi.
import { EngineSim } from './sim.js';
export class CareSim extends EngineSim {
  constructor(c, kind) { super({ sim: {} }); const s = c.sim || {}; Object.assign(this, { fault: c, s, kind, T: 88, set: { ign: 'c' + (kind === 'ign' ? 1 : 0), align: 'toe', tagl: '30' }[kind], slow: false, cranking: false, ct: 0, events: [], ang: 0, x: 0, kmh: 0, vis: 0 }); if (kind === 'align') this.road = 'liscia'; this.tl = 0; }
  start() { if (this.running || this.cranking) return false; this.tl = this.t; if (this.kind === 'ign') { this.cranking = true; this.ct = 0; } else { this.running = true; this.runTime = 0; } return true; }
  stop() { this.running = this.cranking = false; }
  choose(g) { if (g === 'lento') this.slow = !this.slow; else this.set = g; this.tl = this.t; }
  step(dt) {
    const s = this.s; this.T = 88; if (this.kind === 'ign') {
      if (this.cranking) { this.t += dt; this.ct += dt; this.rpm += (210 - this.rpm) * Math.min(1, dt * 6); this.wm = .8; const need = s.cam ? 3.6 : .9; if (!s.crank && this.ct > need) { this.cranking = false; this.running = true; this.runTime = 0; this.wm = 0; } else if (this.ct > 6) { this.cranking = false; this.wm = 0; this.events.push('nostart'); } }
      else { this.wm = 0; super.step(dt); } this.vis = this.rpm / 60 * Math.PI * 2 * dt * (this.slow ? .012 : .09); this.ang += this.vis; return;
    }
    this.t += dt; if (this.running) this.runTime += dt; this.rpm = 0; if (this.kind !== 'align') return; const v = this.running ? 110 : 0; this.kmh += (v - this.kmh) * (1 - Math.exp(-dt * (this.running ? .7 : 2.5))); if (!this.running && this.kmh < 1) this.kmh = 0; this.x += this.kmh / 3.6 * dt;
    this.shake = s.bal && this.kmh > 90 ? 1 : 0;
  }
  get adv() { return this.rpm < 400 ? 0 : (this.s.knk ? .45 : 1) * (10 + 18 * Math.min(1, (this.rpm - 800) / 2200)); }
  get rpmNow() { if (this.rpm < 60) return this.rpm; const m = this.s.misfireCyl, w = Math.max(0, Math.cos((this.t * 1.4 % 1 - .5) * Math.PI)) ** 6; return this.rpm + (Math.random() - .5) * 5 - (m ? this.s.misfireAmp * w * this.idle / this.rpm : 0); }
}
