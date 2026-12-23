// Modello fisico semplificato del motore. Ogni valore mostrato nasce da queste formule.
const noise = a => (Math.random() - .5) * a;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const TIME_ACCEL = 12;      // il riscaldamento scorre 12 volte più veloce del reale

export class EngineSim {
  constructor(fault) { this.reset(fault); }

  reset(fault) {
    this.fault = fault; this.s = fault.sim || {};
    this.diesel = fault.fuel === 'diesel';
    this.idle = this.diesel ? 800 : 820;
    this.max = this.diesel ? 4400 : 6000;
    this.running = false; this.rpm = 0; this.throttle = 0;
    this.T = 20; this.t = 0; this.runTime = 0; this.crank = 0; this.fan = false;
  }
  start() { this.running = true; this.runTime = 0; this.rpm = 250; }
  stop()  { this.running = false; }

  // apertura termostato: 0 chiuso, 1 tutto aperto (87-97 °C)
  get opening() {
    if (this.s.thermostat === 'closed') return 0;
    if (this.s.thermostat === 'open') return 1;
    return clamp((this.T - 87) / 10, 0, 1);
  }

  step(dt) {
    this.t += dt;
    const target = this.running ? this.idle + this.throttle * (this.max - this.idle) : 0;
    this.rpm += (target - this.rpm) * (1 - Math.exp(-dt / (this.running ? .45 : .35)));
    if (!this.running && this.rpm < 15) this.rpm = 0;
    if (this.running) this.runTime += dt;
    this.crank += this.rpm * 6 * dt;            // gradi di manovella (1 giro/min = 6°/s)

    // bilancio termico a parametri concentrati: C·dT/dt = Q - (kb + kr·apertura·efficienza)·(T - Tamb)
    // Q è il calore ceduto al liquido, in kW; k in kW/K; C in kJ/K
    const x = this.rpm / 1000;
    const Q = this.running ? (2.2 + 3.6 * Math.max(0, x - .8)) * (this.s.extraHeat || 1) : 0;
    this.fan = this.fan ? this.T > 92 : this.T > 97;
    const flow = this.running ? clamp(.45 + .3 * x, 0, 1.6) : .1;
    const kr = .16 * flow * (this.fan ? 1.9 : 1) * (this.s.radEff ?? 1);
    const kb = .012;
    this.T += (Q - (kb + kr * this.opening) * (this.T - 20)) / 22 * dt * TIME_ACCEL;
    this.T = clamp(this.T, 20, 135);
  }

  // regime istantaneo: a ogni combustione mancata del cilindro guasto il motore rallenta
  get rpmNow() {
    if (this.rpm < 60) return this.rpm;
    let r = this.rpm + noise(5);
    if (this.s.misfireCyl) {
      // rallentato per essere leggibile sul grafico
      const ph = (this.t * 1.4) % 1;
      r -= this.s.misfireAmp * Math.pow(Math.max(0, Math.cos((ph - .5) * Math.PI)), 6) * (this.idle / this.rpm);
    }
    return r;
  }

  // pressione olio: cresce con i giri, cala con la temperatura (viscosità), limitata dalla valvola
  get oil() {
    if (this.rpm < 60) return 0;
    const visc = 1 + .9 * clamp((90 - this.T) / 70, 0, 1) - .15 * clamp((this.T - 90) / 40, 0, 1);
    let p = (this.s.oilPumpEff ?? 1) * (.6 + 1.5 * this.rpm / 1000) * visc;
    if (this.s.oilDrop && this.t % 9 > 7) p *= 1 - this.s.oilDrop;
    return Math.max(0, Math.min(p, 5) + noise(.04));
  }

  // vibrazione: contenuta su un motore sano, cresce col quadrato dei giri se c'è uno squilibrio
  get vib() {
    if (this.rpm < 60) return 0;
    const k = this.rpm / this.idle, extra = (this.s.vibLevel ?? 1) - 1;
    return Math.max(0, .7 + .3 * k + extra * (.4 + .6 * Math.min(k * k, 12)) + noise(.12));
  }

  get railTarget() { return this.rpm < 60 ? 0 : 300 + 1300 * clamp((this.rpm - this.idle) / 2600, 0, 1); }
  get rail() {
    if (this.rpm < 60) return 0;
    const load = clamp((this.rpm - this.idle) / 2600, 0, 1);
    return this.railTarget - (this.s.railDeficitBar || 0) * (.2 + .8 * load) + noise(12);
  }
  trim(cyl) {
    if (this.rpm < 60) return 0;
    const bad = this.s.injectorBadCyl;
    if (!bad) return noise(1.2);
    return (cyl === bad ? this.s.injectorTrimPct : -this.s.injectorTrimPct / 3) + noise(1.2);
  }
  get phase() { return this.rpm < 60 ? 0 : (this.s.phaseOffsetDeg || 0) + noise(.5); }
}
