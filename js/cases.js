// Adatta una scheda guasto al motore scelto: numero di cilindri, alimentazione, cilindro colpito.
import { faults } from './faults.js';
import { LAYOUTS } from './engine3d.js';
import { EngineSim } from './sim.js';

const it = (v, d) => v.toFixed(d).replace('.', ',');
const num = s => parseFloat(s.replace(',', '.'));
const BALANCE = ['P0263', 'P0266', 'P0269', 'P0272', 'P0275', 'P0278'];
const DIESEL_K = 2.25;                       // compressione diesel rispetto a benzina

export const available = diesel => faults.filter(f => f.fuel !== 'diesel' || diesel);

export function makeCase(f, kind, diesel) {
  const n = LAYOUTS[kind].n, k = diesel ? DIESEL_K : 1, c = JSON.parse(JSON.stringify(f));
  c.fuel = diesel ? 'diesel' : 'benzina';
  const key = Object.keys(c.overrides).find(q => /^(valve|sparkplug)-/.test(q));
  const all = c.id === 'timing-phase';
  const old = all ? 0 : c.sim.injectorBadCyl || c.sim.misfireCyl || (key ? +key.split('-')[1] : 0);
  if (old) {
    const cyl = 1 + Math.floor(Math.random() * n), o = {};
    for (const [q, v] of Object.entries(c.overrides)) o[/^(valve|sparkplug)-/.test(q) ? q.replace(/\d$/, cyl) : q] = v;
    c.overrides = o; c.explanation = c.explanation.replace(/cilindro \d/gi, m => m.replace(/\d/, cyl)).replaceAll('P030' + old, 'P030' + cyl);
    c.intervention = c.intervention.replace(/cilindro \d/gi, m => m.replace(/\d/, cyl));
    c.dtc.forEach(d => { d.code = d.code === 'P0269' ? BALANCE[cyl - 1] : d.code === 'P030' + old ? 'P030' + cyl : d.code; d.desc = d.desc.replace(/cilindro \d/gi, m => m.replace(/\d/, cyl)); });
    if (c.sim.misfireCyl) c.sim.misfireCyl = cyl; if (c.sim.injectorBadCyl) c.sim.injectorBadCyl = cyl; c.cyl = cyl;
  }
  if (all) { c.overrides = {}; for (let i = 1; i <= n; i++) c.overrides['sparkplug-' + i] = { value: it(9.6 + Math.random() * .3, 1) + ' bar', ok: false }; }
  if (k !== 1) for (const [q, v] of Object.entries(c.overrides)) if (q.startsWith('sparkplug')) for (const w of [v, v.wet]) if (w) { const nv = it(num(w.value) * k, 1) + ' bar'; c.explanation = c.explanation.replaceAll(w.value, nv); w.value = nv; }

  const r = {};
  for (let i = 1; i <= n; i++) {
    r['valve-' + i] = { value: it(.16 + Math.random() * .03, 2) + ' mm', ok: true };
    const p = (11.8 + Math.random() * .5) * k; r['sparkplug-' + i] = { value: it(p, 1) + ' bar', ok: true, wet: { value: it(p + .3, 1) + ' bar', ok: true } };
  }
  r['oil-pressure'] = { value: it(1.8 + Math.random() * .15, 1) + ' bar', ok: true };
  r['head-flatness'] = { value: it(.02 + Math.random() * .02, 2) + ' mm', ok: true };
  r['crank-axial'] = { value: it(.13 + Math.random() * .08, 2) + ' mm', ok: true };
  for (const [q, v] of Object.entries(c.overrides)) r[q] = { ...v, wet: v.wet || { value: v.value, ok: v.ok } };
  c.readings = r;

  // freeze frame: condizioni in cui il codice si è memorizzato, calcolate dallo stesso modello fisico
  const s = new EngineSim(c); s.start(); s.throttle = .22; for (let i = 0; i < 1400; i++) s.step(.05);
  c.freeze = [['Regime motore', Math.round(s.rpm / 10) * 10 + ' giri/min'], ['Temperatura liquido', Math.round(s.T) + ' °C'], ['Pressione olio', it(s.oil, 1) + ' bar'], ['Carico calcolato', '38 %'], ['Velocità veicolo', '52 km/h'], ['Tensione batteria', '14,1 V']];
  return c;
}
