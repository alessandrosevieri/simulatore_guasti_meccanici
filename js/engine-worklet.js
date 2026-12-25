// Suono del motore sintetizzato: ogni combustione eccita alcune risonanze.
class EngineVoice extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = {rpm: 0, load: 0, gain: 0}; this.ph = 0; this.k = -1; this.g = 0; this.r = 0; this.t = 0;
    this.port.onmessage = e => Object.assign(this.p, e.data);
    const res = (f, d) => { const w = 2 * Math.PI * f / sampleRate, q = Math.exp(-1 / (d * sampleRate)); return {a: 2 * q * Math.cos(w), b: -q * q, y1: 0, y2: 0, s: Math.sin(w)}; };
    this.R = {low: res(62, .035), mid: res(135, .02), hi: res(310, .009), tick: res(3400, .004), tick2: res(5200, .003), knock: res(420, .014), knock2: res(180, .02)};
    this.n = 0; this.w = 0;
  }
  ring(r, x) { const y = x * r.s + r.a * r.y1 + r.b * r.y2; r.y2 = r.y1; r.y1 = y; return y; }
  process(_, out) {
    const o = out[0][0], p = this.p, R = this.R;
    for (let i = 0; i < o.length; i++) {
      this.r += (p.rpm - this.r) * .0004; this.g += ((p.rpm > 60 || p.ev ? p.gain : 0) - this.g) * .0006; this.t += 1 / sampleRate;
      let ex = 0, tk = 0, kn = 0;
      this.ph += this.r / 120 / sampleRate; if (this.ph >= 1) this.ph -= 1;
      const k = Math.floor(this.ph * (p.order ? p.order.length : 4));
      if (k !== this.k && this.r > 60) {
        this.k = k;
        const cyl = (p.order || [1, 3, 4, 2])[k];
        let a = .85 + Math.random() * .3;
        if (p.miss === cyl) a *= .15; if (p.rough) a *= 1 - p.rough * .5 * Math.random();
        ex = a; this.n = Math.max(this.n, a * (.5 + p.load));
        const slow = Math.min(1, 1600 / this.r + .25);
        if (p.tick && k === 1) tk += 1.3 * p.tick * slow;
        if (p.lifters) tk += .6 * p.lifters * slow;
        if (p.diesel) tk += .28 + (p.clatter || 0) * (cyl === p.bad ? .8 : .2);
        if (p.knock && k % 2 === 0) kn += p.knock * (.6 + p.load);
        if (p.rattle && Math.random() < .6) tk += p.rattle * Math.random() * .7;
      }
      this.n *= .9985; const wn = Math.random() * 2 - 1; this.w += (wn - this.w) * .09;
      let s = this.ring(R.low, ex) * 1.5 + this.ring(R.mid, ex) * 1.0 + this.ring(R.hi, ex) * (.35 + p.load * .5);
      s += this.w * this.n * .35 + this.w * Math.min(.12, this.r / 50000);
      s += (this.ring(R.tick, tk) + this.ring(R.tick2, tk) * .6) * .75 + (this.ring(R.knock, kn) + this.ring(R.knock2, kn) * 1.4) * 1.3;
      const f = this.r / 60;
      if (p.whir) s += p.whir * .16 * Math.sin(2 * Math.PI * (this.wp = ((this.wp || 0) + f * 21 / sampleRate) % 1)) * (1 + .5 * Math.sin(this.t * 9)) + p.whir * wn * .05;
      if (p.squeal) s += p.squeal * .16 * Math.sin(2 * Math.PI * (this.sp = ((this.sp || 0) + (1900 + this.r * .25) / sampleRate) % 1)) * Math.max(0, .5 + .5 * Math.sin(2 * Math.PI * (this.sq = ((this.sq || 0) + f / sampleRate) % 1)));
      const fo = (p.nout || 0) / 60, fi = (p.nin || 0) / 60;
      if (p.whine && fo > 1) s += p.whine * .22 * Math.min(1, fo / 20) * Math.sin(2 * Math.PI * (this.gp = ((this.gp || 0) + fo * 17 / sampleRate) % 1));
      if (p.bear && fi > 2) s += p.bear * .5 * this.w * (1 + Math.sin(2 * Math.PI * (this.bp = ((this.bp || 0) + fi * 5.4 / sampleRate) % 1))) + p.bear * .09 * Math.sin(2 * Math.PI * (this.bq = ((this.bq || 0) + fi * 9 / sampleRate) % 1));
      if (p.tooth && fo > .5) { this.tp = (this.tp || 0) + fo / 4 / sampleRate; if (this.tp >= 1) { this.tp -= 1; this.R.knock.y1 += .9; this.R.tick.y1 += .8; } }
      if (p.grind) s += wn * .5 * (Math.sin(2 * Math.PI * (this.gr = ((this.gr || 0) + 95 / sampleRate) % 1)) > .1 ? 1 : .15);
      if (p.leak) s += p.leak * (this.w * this.n * 2.2 + wn * this.n * .35);
      this.wg = (this.wg || 0) + ((p.wm ? 1 : 0) - (this.wg || 0)) * .0008; if (this.wg > .001) { this.wf = (this.wf || 0) + ((p.wm || .2) - (this.wf || 0)) * .0004; const q = this.wq = ((this.wq || 0) + (170 + 330 * this.wf) / sampleRate) % 1; s += this.wg * (.34 * Math.sin(2 * Math.PI * q) + .2 * Math.sin(6 * Math.PI * q) + .1 * Math.sin(2 * Math.PI * 7 * q) + this.w * .35) * (.85 + .15 * Math.sin(this.t * 70)) + (p.wm === .45 ? wn * .12 * Math.max(0, Math.sin(this.t * 23)) : 0); }
      // trazione elettrica: sibilo continuo che sale con la velocita', senza battiti (mai modularlo in ampiezza: sembra un elicottero)
      this.ve = (this.ve || 0) + ((p.ev || 0) - (this.ve || 0)) * .0002; this.le = (this.le || 0) + ((p.evl || 0) - (this.le || 0)) * .0002;
      if (this.ve > .3) { const v = this.ve, q = this.eq = ((this.eq || 0) + (90 + v * 11) / sampleRate) % 1, h = this.eh = ((this.eh || 0) + (240 + v * 27.3) / sampleRate) % 1, A = Math.min(1, v / 12) * (.35 + .65 * this.le), T = 2 * Math.PI; s += A * (.26 * Math.sin(T * q) + .09 * Math.sin(2 * T * q) + .09 * Math.sin(T * h)) + wn * .02 * Math.min(1, v / 60); }
      if (p.shield) s += p.shield * .5 * Math.sin(2 * Math.PI * (this.sh = ((this.sh || 0) + 1130 / sampleRate) % 1)) * (this.ph * 8 % 1 < .3 ? 1 : .1);
      if (p.road) s += this.w * p.road * 1.1;
      if (p.scr) s += p.scr * (.35 * Math.sin(2 * Math.PI * (this.sc = ((this.sc || 0) + 2350 / sampleRate) % 1)) * (.7 + .3 * Math.sin(this.t * 60)) + wn * .25);
      if (p.hum) s += p.hum * .6 * Math.sin(2 * Math.PI * (this.hu = ((this.hu || 0) + p.humf / sampleRate) % 1)) * (.75 + .25 * Math.sin(2 * Math.PI * (this.hv = ((this.hv || 0) + p.humf / 11 / sampleRate) % 1)));
      if (p.click) { this.cl = (this.cl || 0) + p.click / sampleRate; if (this.cl >= 1) { this.cl -= 1; R.tick.y1 += 1.2; R.knock.y1 += .5; } }
      if (p.clunk !== this.ck) { if (this.ck !== undefined && p.clunk > this.ck) { this.live = 1; if (p.soft) { R.tick.y1 += .9; R.knock.y1 += .7; } else { R.knock.y1 += 2.4; R.knock2.y1 += 2.6; } } this.ck = p.clunk; } this.live = (this.live || 0) * .99995;
      if (p.rpm < 60 && !p.ev && (p.nout > 5 || p.grind || p.road > .01 || this.wg > .001 || this.live > .1)) { o[i] = Math.tanh(s * .42) * p.gain * .7; continue; }
      o[i] = Math.tanh(s * .42) * this.g * .7;
    }
    for (let c = 1; c < out[0].length; c++) out[0][c].set(o);
    return true;
  }
}
registerProcessor('engine-voice', EngineVoice);
