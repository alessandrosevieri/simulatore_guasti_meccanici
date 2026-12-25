// Luci, airbag, rete CAN e assistenza alla guida: comportamento semplificato a quadro acceso.
import { EngineSim } from './sim.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export class NetSim extends EngineSim {
  constructor(c, kind) { super({ sim: {} }); Object.assign(this, { fault: c, s: c.sim || {}, kind, T: 20, set: { luci: 'low', srs: 'fermo', can: 'tutto', adas: 'front' }[kind], events: [], ct: -1, own: 0, dist: 60, tv: 0, lane: 0, brk: 0, turnOn: false, lux: 0, tl: 0, warn: 0, gap: 0, park: 3 }); }
  start() { if (this.running) return false; this.running = true; this.runTime = 0; this.tl = this.t; return true; }
  stop() { this.running = false; this.ct = -1; this.own = this.kmh = 0; }
  choose(g) { if (this.kind === 'srs') { this.ct = g === 'urto' ? 0 : -1; } if (this.kind === 'adas' && g !== this.set) { this.dist = g === 'park' ? 0 : 60; this.park = 3; this.lane = 0; this.vt = 84; this.own = 84; this.ph = 0; } this.set = g; this.tl = this.t; }
  step(dt) {
    this.t += dt; if (this.running) this.runTime += dt; this.rpm = 0; const on = this.running, s = this.s;
    if (this.kind === 'luci') { const f = s.turn ? 168 : 90; this.turnOn = on && this.set === 'turn' && (this.t * f / 60) % 1 < .5; const l = on && (this.set === 'low' || this.set === 'high') ? 1 : 0; this.low = [l && !s.relay && !s.bulb ? 1 : 0, l && !s.relay ? 1 : 0]; }
    // urto al rallentatore: 1 secondo sullo schermo vale 12 millesimi
    if (this.kind === 'srs' && this.ct >= 0) { if (on) this.ct = Math.min(150, this.ct + dt * 12); else this.ct = -1; }
    if (this.kind === 'adas') {
      const act = on; this.kmh = 0; if (!on) { this.own = 0; return; } if (this.set === 'park') { this.own = 0; this.ph = (this.ph || 0) + dt; this.park = 1.65 + 1.35 * Math.cos(this.ph * .55); return; }
      this.ph = (this.ph || 0) + dt; const c = this.ph % 14, brake = this.set === 'brake'; this.vt = brake ? c < 4 ? 84 : c < 8 ? 40 : 84 : 84; this.tv += (this.vt - this.tv) * (1 - Math.exp(-dt * 1.4)); const sees = act && this.radar, want = sees ? clamp(this.tv + (this.dist - 42) * 1.6, 0, 84) : brake && c >= 4 && c < 9 && this.dist < 24 ? 36 : 84;
      this.own += (want - this.own) * (1 - Math.exp(-dt * (want < this.own ? 1.8 : .7))); this.brk = this.own - want > 4 ? 1 : 0; this.dist = clamp(this.dist + (this.tv - this.own) / 3.6 * dt, 6, 90); this.warn = !sees && this.dist < 26 ? 1 : 0; const lk = act && this.camera; this.lane = this.set === 'lane' ? (lk ? .16 * Math.sin(this.ph * .9) : s.cam ? .5 + .2 * Math.sin(this.ph * .8) : s.steer ? .3 * Math.sin(this.ph * 2.6) : .75 * Math.sin(this.ph * .5)) : 0; this.kmh = this.own;
    }
  }
  // ogni sistema lavora solo se il suo sensore è sano
  get radar() { const s = this.s; return !s.aim && !s.conn && !(s.paint && this.dist > 38); }
  get camera() { const s = this.s; return !s.cam && !s.glass && !s.steer; }
  get rpmNow() { return 0; }
}
