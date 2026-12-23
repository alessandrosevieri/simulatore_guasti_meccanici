// Cambi 3D costruiti da codice: manuale, doppia frizione, automatico epicicloidale, CVT.
// X = asse degli alberi (lato motore a sinistra). Le ruote ingranano davvero: i denti rispettano i rapporti.
import * as THREE from 'three';
import { M } from './materials.js';
import { mesh, box, cyl, cylX, cylZ, tube, bolt, hull } from './engine3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D = Math.PI / 180, TAU = Math.PI * 2, MOD = .055, CD = 20 * MOD * 2 / 2;
export const BOXES = { manual: 'Manuale 5 marce', dct: 'Doppia frizione (DSG)', auto: 'Automatico 6 marce', cvt: 'Variazione continua (CVT)' };
const PAIRS = { manual: [[9, 31], [13, 27], [17, 23], [20, 20], [23, 17]], dct: [[9, 31], [13, 27], [17, 23], [20, 20], [22, 18], [24, 16]] };
export const FINAL = 68 / 17;
/* epicicloidali dell'automatico: gruppo d'ingresso 71/37 e gruppo Ravigneaux 84/36/30 */
const F = 71 / 108;
const AUTO = [ // [innesti, velocità corona uscita, portasatelliti, solare grande, solare piccolo] con ingresso = 1
  ['AD', { nc: 0, s2: F }], ['AC', { s1: 0, s2: F }], ['AB', { s1: F, s2: F }], ['AE', { nc: 1, s2: F }], ['BE', { nc: 1, s1: F }], ['CE', { nc: 1, s1: 0 }]
].map(([packs, k]) => { // corona·84 + s1·36 = nc·120 ;  corona·84 - s2·30 = nc·54
  let { nc, s1, s2 } = k, nr; if (nc === undefined) { nc = (s1 * 36 + s2 * 30) / 66; } nr = s2 !== undefined ? (54 * nc + 30 * s2) / 84 : (120 * nc - 36 * s1) / 84;
  s1 ??= (120 * nc - 84 * nr) / 36; s2 ??= (84 * nr - 54 * nc) / 30; return { packs, nr, nc, s1, s2 };
});
export const RATIOS = { manual: PAIRS.manual.map(([a, b]) => b / a), dct: PAIRS.dct.map(([a, b]) => b / a), auto: AUTO.map(a => 1 / a.nr), cvt: [2.45, .42] };
export const AUTO_FINAL = 3.4;

/* ruota dentata elicoidale lungo X; il dente 0 guarda verso +Y */
function gear(z, w, hel, mat, info, parent, m = MOD, bore = 0) {
  const r = z * m / 2, prof = [], pitch = TAU / z, pos = [], ns = hel ? 5 : 1;
  for (let i = 0; i < z; i++) for (const [a, q] of [[-.31, -1.2], [-.24, -.6], [-.12, .95], [.12, .95], [.24, -.6], [.31, -1.2]]) prof.push([(i + a) * pitch, r + q * m]);
  const n = prof.length, P = (k, s) => { const [a, q] = prof[k % n], t = a + hel * w * (s / ns - .5) / r; return [(s / ns - .5) * w, Math.cos(t) * q, Math.sin(t) * q]; }, tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let s = 0; s < ns; s++) for (let k = 0; k < n; k++) { const a = P(k, s), b = P(k + 1, s), c = P(k, s + 1), d = P(k + 1, s + 1); tri(a, b, c); tri(b, d, c); }
  for (const s of [0, ns]) for (let k = 0; k < n; k++) { const a = P(k, s), b = P(k + 1, s), o = [a[0], bore ? Math.cos(Math.atan2(a[2], a[1])) * bore : 0, bore ? Math.sin(Math.atan2(a[2], a[1])) * bore : 0]; s ? tri(o, a, b) : tri(o, b, a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const o = new THREE.Group(); parent.add(o); const me = mesh(g, mat, info, null, o);
  if (r > .42) { for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(r * .62, r * .1, 8, 40).rotateY(Math.PI / 2), mat, info, V(s * w / 2, 0, 0), o).scale.x = .25; } for (let i = 0; i < 6; i++) mesh(cylX(r * .09, w + .012, 14), M.dark, info, V(0, Math.cos(i * 60 * D) * r * .62, Math.sin(i * 60 * D) * r * .62), o); }
  o.userData.skin = o.children.filter(c => c.material === mat); o.userData.mat = mat; return o;
}
function ringGear(z, w, mat, info, parent, m, out) {
  const r = z * m / 2, s = new THREE.Shape(); s.absarc(0, 0, out, 0, TAU); const h = new THREE.Path(), p = TAU / z;
  for (let i = 0; i < z; i++) for (const [a, q] of [[-.3, 1.2], [-.12, -.9], [.12, -.9], [.3, 1.2]]) { const t = -(i + a) * p, x = Math.cos(t) * (r + q * m), y = Math.sin(t) * (r + q * m); i || a > -.3 ? h.lineTo(x, y) : h.moveTo(x, y); } h.closePath(); s.holes.push(h);
  const o = new THREE.Group(); parent.add(o); mesh(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 60 }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), mat, info, null, o); o.userData.skin = o.children.slice(); o.userData.mat = mat; return o;
}
const disc = (ro, ri, w, mat, info, at, parent) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, TAU); if (ri) s.holes.push(new THREE.Path().absarc(0, 0, ri, 0, TAU)); return mesh(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), mat, info, at, parent); };
const bearing = (x, y, z, r, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); disc(r, r * .82, .16, M.steel, 'bearing', null, g); disc(r * .55, r * .3, .16, M.machined, 'bearing', null, g); for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(r * .15, 14, 10), M.machined, 'bearing', V(0, Math.cos(i * 40 * D) * r * .68, Math.sin(i * 40 * D) * r * .68), g); return g; };
const flow = (o, on) => o.userData.skin.forEach(m => m.material = on ? M.flow : o.userData.mat);

export function buildGearbox(kind) {
  const root = new THREE.Group(), U = new THREE.Group(); root.add(U); const pts = {}, mv = [], packs = {}, st = { section: false, bench: true, case: true };
  const lift = kind === 'auto' ? .3 : kind === 'cvt' ? 1.75 : 1.55; U.position.y = lift;
  const part = (id, x, y, z, parent = U) => { const g = new THREE.Group(); parent.add(g); mv.push({ g, id, v: V(x, y, z) }); return g; };
  const anchor = (id, parent, p) => { const o = new THREE.Object3D(); o.position.copy(p); parent.add(o); pts[id] = o; };
  const shaft = (parent, r, x0, x1, mat, info) => mesh(cylX(r, x1 - x0, 28), mat, info, V((x0 + x1) / 2, 0, 0), parent);
  const caseMeshes = []; let parts, tick, xEnd = 2.2;
  const cs = part('case', .6, -.4, -7.5);
  const shell = (circ, x0, x1, end = true, id = 'case') => {
    const sh = new THREE.Shape(hull(circ, .16).map(([z, y]) => new THREE.Vector2(-z, y)).reverse()), hole = new THREE.Path(hull(circ, .05).map(([z, y]) => new THREE.Vector2(-z, y))); const full = sh.clone(); sh.holes.push(hole);
    const add = (s, d, x) => caseMeshes.push(mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).rotateY(Math.PI / 2), M.alu, id, V(x, 0, 0), cs)); add(sh, x1 - x0, x0); if (end) add(full, .1, x1);
    const h = hull(circ, .2), stp = Math.floor(h.length / 14); for (let i = 0; i < h.length; i += stp) { caseMeshes.push(mesh(cylX(.09, .12, 12), M.alu, id, V(x0 + .06, h[i][1], h[i][0]), cs)); bolt(V(x0 + .16, h[i][1], h[i][0]), V(1, 0, 0), .055, cs); }
    for (let k = 1; k < 5; k++) { const x = x0 + (x1 - x0) * k / 5, rb = new THREE.Shape(hull(circ, .22).map(([z, y]) => new THREE.Vector2(-z, y)).reverse()); rb.holes.push(new THREE.Path(hull(circ, .13).map(([z, y]) => new THREE.Vector2(-z, y)))); caseMeshes.push(mesh(new THREE.ExtrudeGeometry(rb, { depth: .045, bevelEnabled: false }).rotateY(Math.PI / 2), M.alu, id, V(x, 0, 0), cs)); }
  };
  /* differenziale condiviso: pignone sull'albero secondario, corona e satelliti */
  const DP = V(0, -CD - 1.17, -2.027), diffRot = [];
  function differential(x, axis = V(0, -CD, 0)) {
    const d = V(0, axis.y - 1.17, -2.027), p = part('diff', 0, -.2, -2.4), g = new THREE.Group(); g.position.copy(d).setX(x); p.add(g);
    gear(68, .3, -.45, M.forged, 'diff', g); const cg = new THREE.Group(); g.add(cg); mesh(cylX(.62, .9, 36), M.pan, 'diff', V(.3, 0, 0), cg); disc(1.0, .2, .1, M.pan, 'diff', V(.2, 0, 0), cg); for (let i = 0; i < 8; i++) bolt(V(.27, Math.cos(i * 45 * D) * .85, Math.sin(i * 45 * D) * .85), V(1, 0, 0), .06, cg);
    for (const s of [-1, 1]) { mesh(cylX(.2, 1.5, 28), M.steel, 'diff', V(.3 + s * 1.1, 0, 0), g); disc(.42, .12, .12, M.steel, 'diff', V(.3 + s * 1.8, 0, 0), g); for (let i = 0; i < 6; i++) mesh(cylX(.045, .13, 10), M.dark, 'diff', V(.3 + s * 1.8, Math.cos(i * 60 * D) * .32, Math.sin(i * 60 * D) * .32), g); }
    diffRot.push(g); return d;
  }
  /* sincronizzatore: mozzo, manicotto scorrevole, anelli conici, forcella */
  function synchro(rotor, x, y, forkParent, side = 1) {
    mesh(cylX(.36, .2, 32), M.gear, 'synchro', V(x, 0, 0), rotor); const sl = new THREE.Group(); sl.position.x = x; rotor.add(sl);
    disc(.5, .35, .17, M.bluish, 'synchro', null, sl); for (const s of [-1, 1]) disc(.54, .35, .035, M.bluish, 'synchro', V(s * .07, 0, 0), sl); for (let i = 0; i < 24; i++) mesh(box(.16, .02, .035, .005), M.steel, 'synchro', V(0, Math.cos(i * 15 * D) * .505, Math.sin(i * 15 * D) * .505), sl);
    for (const s of [-1, 1]) mesh(cylX(.33, .06, 32, .37).rotateY(s < 0 ? Math.PI : 0), M.brass, 'synchro', V(x + s * .125, 0, 0), rotor);
    const fk = new THREE.Group(); fk.position.set(x, y, 0); forkParent.add(fk); mesh(new THREE.TorusGeometry(.6, .06, 10, 30, Math.PI * .95).rotateY(Math.PI / 2).rotateX(-Math.PI * .02 + Math.PI), M.alu, 'fork', null, fk);
    mesh(box(.12, .14, .75, .04), M.alu, 'fork', V(0, .0, -.92), fk); mesh(cylX(.1, .3, 20), M.alu, 'fork', V(0, 0, -1.25), fk); return { sl, fk, x };
  }
  const loops = [];                                   // [ruota, albero di riferimento, rapporto, sfasamento]
  const meshOff = z1 => z1 % 2 ? 0 : 1;               // il vano di una ruota accoglie il dente dell'altra

  if (kind === 'manual' || kind === 'dct') {
    const P = PAIRS[kind], dct = kind === 'dct', X = dct ? { 1: .4, 2: -1.2, 3: 1.0, 4: -.25, 5: 1.35, 6: -.6 } : { 1: -1.0, 2: -.35, 3: .1, 4: .8, 5: 1.25 };
    const H = dct ? [[-.9, [2, 6]], [.05, [4, 0]], [.7, [1, 3]], [1.65, [0, 5]]] : [[-.675, [1, 2]], [.45, [3, 4]], [1.55, [5, 0]]];
    if (dct) H[3][1] = [5, 0];
    const inP = part('input', 0, 2.0, 0), outP = part('output', 0, 0, 2.6), fkP = part('forks', 0, .1, -2.7);
    const I = new THREE.Group(), I2 = new THREE.Group(), O = new THREE.Group(); inP.add(I, I2); const oG = new THREE.Group(); oG.position.y = -CD; outP.add(oG); oG.add(O);
    shaft(I, .15, -2.95, dct ? 1.75 : 1.95, M.bluish, 'inshaft'); if (dct) shaft(I2, .22, -2.5, -.02, M.straw, 'inshaft2');
    bearing(-1.95, 0, 0, .42, inP); bearing(dct ? 1.85 : 1.95, 0, 0, .4, inP); bearing(-1.95, 0, 0, .46, oG); bearing(2.0, 0, 0, .42, oG); shaft(O, .19, -2.0, 2.05, M.straw, 'outshaft'); gear(17, .32, .45, M.straw, 'outshaft', O).position.x = -1.6;
    const gears = {}, syn = [];
    P.forEach(([a, b], i) => {
      const n = i + 1, x = X[n], S = dct && n % 2 === 0 ? I2 : I, looseIn = !dct && n > 2, w = .2;
      const ga = gear(a, w, .4, M.bluish, 'gear' + n, looseIn ? inP : S), gb = gear(b, w, -.4, M.straw, 'gear' + n, looseIn ? O : oG); ga.position.x = gb.position.x = x; const o = meshOff(a) * Math.PI / b;
      if (looseIn) { gb.rotation.x = o; loops.push([ga, 'out', b / a, 0]); } else loops.push([gb, S === I2 ? 'in2' : 'in', a / b, o]);
      gears[n] = [ga, gb]; if (kind === 'manual') { anchor('sync-' + n, looseIn ? inP : oG, V(x + (H.find(h => h[1].includes(n))[0] > x ? .12 : -.12), .5, .3)); }
    });
    H.forEach(([x, g]) => { const onIn = !dct && g[0] > 2, s = synchro(onIn ? I : O, x, onIn ? 0 : -CD, fkP); s.g = g; syn.push(s); });
    mesh(cylX(.07, 3.9, 20), M.machined, 'fork', V(0, 0, -1.25), fkP); mesh(cylX(.07, 3.9, 20), M.machined, 'fork', V(0, -CD, -1.25), fkP);
    const d = differential(-1.6); shell([[0, 0, dct ? .75 : .85], [-CD, 0, 1.0], [d.y, d.z, 1.95]], -2.05, 2.1); shell([[0, 0, 1.3], [d.y, d.z, 1.1]], -3.25, -2.05, false, 'bell');
    /* frizione */
    const cl = part('clutch', -3.2, 0, 0), cl2 = part('clutch', -2.1, 0, 0), cl3 = part('clutch', -1.2, 0, 0), E = new THREE.Group(), DR = new THREE.Group(), DR2 = new THREE.Group(), PP = new THREE.Group(); let rb;
    cl.add(E); cl2.add(DR, DR2); cl3.add(PP);
    if (!dct) {
      disc(1.2, .15, .13, M.gear, 'flywheel', V(-3.12, 0, 0), E); mesh(cylX(1.24, .06, 80), M.steel, 'flywheel', V(-3.15, 0, 0), E); for (let i = 0; i < 6; i++) bolt(V(-3.04, Math.cos(i * 60 * D) * .3, Math.sin(i * 60 * D) * .3), V(1, 0, 0), .06, E);
      disc(.98, .62, .09, M.friction, 'clutchdisc', V(-3.0, 0, 0), DR); disc(.66, .13, .03, M.steel, 'clutchdisc', V(-3.0, 0, 0), DR); mesh(cylX(.22, .2, 24), M.steel, 'clutchdisc', V(-2.98, 0, 0), DR); for (let i = 0; i < 6; i++) { const h = new THREE.Group(); h.rotation.x = i * 60 * D; DR.add(h); mesh(cylZ(.075, .24, 14), M.gear, 'clutchdisc', V(-2.98, .44, 0), h); } for (let i = 0; i < 16; i++) mesh(cylX(.03, .1, 8), M.dark, 'clutchdisc', V(-3.0, Math.cos(i * 22.5 * D) * .8, Math.sin(i * 22.5 * D) * .8), DR);
      disc(1.0, .6, .1, M.gear, 'pressure', V(-2.88, 0, 0), PP); mesh(new THREE.CylinderGeometry(.8, 1.14, .24, 40, 1, true).rotateZ(-Math.PI / 2), Object.assign(M.steel.clone(), { side: THREE.DoubleSide }), 'pressure', V(-2.72, 0, 0), PP);
      const fing = []; for (let i = 0; i < 16; i++) { const h = new THREE.Group(); h.rotation.x = i * 22.5 * D; PP.add(h); const f = mesh(box(.025, .56, .13, .01), M.steel, 'pressure', V(-2.62, .52, 0), h); f.rotation.z = -.22; fing.push(f); }
      rb = new THREE.Group(); rb.position.x = -2.42; cl3.add(rb); disc(.32, .19, .16, M.machined, 'release', null, rb); const lev = mesh(box(.1, .16, 1.5, .04), M.forged, 'release', V(.12, 0, 1.0), rb); lev.rotation.y = .1;
      anchor('disc', DR, V(-3.0, .8, .5)); anchor('travel', rb, V(0, .1, 1.2)); tick = { rb, fing, PP };
    } else {
      disc(1.24, .12, .1, M.gear, 'flywheel', V(-3.18, 0, 0), E); mesh(new THREE.CylinderGeometry(1.22, 1.22, .55, 48, 1, true, 0, Math.PI * 1.25).rotateZ(Math.PI / 2), Object.assign(M.gear.clone(), { side: THREE.DoubleSide }), 'k1', V(-2.86, 0, 0), E);
      packs.K1 = []; packs.K2 = []; for (let i = 0; i < 6; i++) { packs.K1.push(disc(1.14, .78, .035, i % 2 ? M.steel : M.friction, 'k1', V(-3.06 + i * .075, 0, 0), i % 2 ? E : DR)); packs.K2.push(disc(.68, .36, .035, i % 2 ? M.steel : M.friction, 'k2', V(-3.06 + i * .075, 0, 0), i % 2 ? E : DR2)); }
      disc(.8, .15, .05, M.steel, 'k1', V(-2.56, 0, 0), DR); disc(.38, .22, .4, M.steel, 'k2', V(-2.86, 0, 0), DR2); anchor('pack-1', E, V(-2.8, .95, .3)); anchor('pack-2', E, V(-2.8, .5, .3));
      const mec = part('mech', 0, 0, 3.2); mesh(box(2.1, 1.3, .34, .08), M.alu, 'mech', V(.2, -.6, 1.35), mec); mesh(box(1.5, .7, .2, .06), M.plastic, 'mech', V(.2, -.35, 1.6), mec); for (let i = 0; i < 5; i++) mesh(cylZ(.11, .34), M.steel, 'mech', V(-.6 + i * .4, -1.0, 1.65), mec); mesh(cylX(.24, .6), M.pan, 'mech', V(1.45, -.3, 1.4), mec);
    }
    anchor('bear', inP, V(-1.95, .3, .3)); anchor('fork', fkP, V(H[1][0], .1, -1.1)); anchor('teeth', oG, V(X[3] , .5, .55)); anchor('oil', root, V(.6, lift + d.y - 1.2, d.z + 1.4));
    parts = [['case', 'Scatola del cambio', [], 'Scarica prima l\'olio e controlla il tappo magnetico.'], ['clutch', dct ? 'Doppia frizione' : 'Frizione e volano', ['case'], dct ? 'Serve l\'attrezzo specifico: i giochi vanno registrati al rimontaggio.' : 'Allenta lo spingidisco a croce. Per rimontare il disco usa lo spinotto di centraggio.'],
      ...(dct ? [['mech', 'Unità meccatronica', ['case'], 'Contiene centralina ed elettrovalvole: attenzione alle cariche elettrostatiche.']] : []),
      ['forks', 'Aste e forcelle', ['case', ...(dct ? ['mech'] : [])], 'Attenzione alle sfere e alle molle di arresto.'], ['diff', 'Differenziale', ['case'], 'Controlla il gioco tra corona e pignone.'], ['input', dct ? 'Alberi primari' : 'Albero primario', ['clutch', 'forks'], 'I cuscinetti si estraggono con la pressa, spingendo sull\'anello interno.'], ['output', 'Albero secondario', ['forks', 'diff'], 'Tieni in ordine ruote, sincronizzatori e anelli.']];
    const A = { in: 0, in2: 0, out: 0, e: 0 }, shift = syn.map(() => 0);
    tick = Object.assign(tick || {}, { run(s, dt, k) {
      const w = 6 * dt / k; A.e += s.rpm * w; A.in += s.nIn * w; A.in2 += (s.nIn2 || 0) * w; A.out -= s.nOut * w;
      E.rotation.x = A.e * D; I.rotation.x = A.in * D; I2.rotation.x = A.in2 * D; O.rotation.x = A.out * D; DR.rotation.x = A.in * D; DR2.rotation.x = A.in2 * D; if (!dct) PP.rotation.x = A.e * D;
      for (const [g, f, r, o] of loops) g.rotation.x = -A[f] * r * D + o;
      const act = [s.gear, s.pre || 0]; syn.forEach((y, i) => { const g = act.find(q => q && y.g.includes(q)), t = g ? Math.sign(X[g] - y.x) * .1 : 0; shift[i] += (t - shift[i]) * Math.min(1, dt * 9); y.sl.position.x = y.x + shift[i]; y.fk.position.x = y.x + shift[i]; });
      for (const n in gears) for (const g of gears[n]) flow(g, +n === s.gear);
      if (!dct) { const o = s.open || 0; tick.rb.position.x = -2.42 - .09 * o; tick.PP.children[0].position.x = -2.88 + .05 * o; tick.fing.forEach(f => f.rotation.z = -.22 + .2 * o); }
      else { packs.K1.forEach((m, i) => m.material = s.k === 1 ? M.packOn : i % 2 ? M.steel : M.friction); packs.K2.forEach((m, i) => m.material = s.k === 2 ? M.packOn : i % 2 ? M.steel : M.friction); }
      diffRot[0].rotation.x = -A.out / FINAL * D + Math.PI / 68; } });
  }

  if (kind === 'auto') {
    const m = .0262, conv = part('converter', -3, 0, 0), fr = part('front', -1.1, 0, 2.5), rv = part('rav', 1.0, 0, 2.5), pk = part('packs', 0, 2.6, 0), vb = part('valve', 0, -1.2, 0), op = part('outshaft', 1.6, 0, 0), sh = part('front', -1.1, 0, 2.5);
    /* convertitore */
    const T = new THREE.Group(), TU = new THREE.Group(), STA = new THREE.Group(); T.position.x = TU.position.x = STA.position.x = -2.55; conv.add(T, TU, STA); const lathe = (p, mat, info, g) => mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 64).rotateZ(-Math.PI / 2), mat, info, null, g);
    const arc = (s, r) => [...Array(17)].map((_, i) => { const a = i / 16 * Math.PI; return [.8 - Math.cos(a) * r, s * Math.sin(a) * r]; }), ds = q => Object.assign(q.clone(), { side: THREE.DoubleSide }), im = ds(M.gear), tm = ds(M.straw); const cover = [lathe(arc(1, .46), im, 'impeller', T), lathe([[.18, -.5], [.4, -.52], [1.1, -.42], [1.27, -.3], [1.27, .02]], im, 'impeller', T)]; cover.forEach(c => c.userData.skin = 1);
    lathe(arc(-1, .4), tm, 'turbine', TU); for (let i = 0; i < 26; i++) for (const [g, s, mt] of [[T, 1, im], [TU, -1, tm]]) { const h = new THREE.Group(); h.rotation.x = i / 26 * TAU; g.add(h); const q = new THREE.Shape(); q.moveTo(.42, 0); q.absarc(.8, 0, .38, Math.PI, 0, true); q.lineTo(.96, 0); q.absarc(.8, 0, .16, 0, Math.PI, false); q.closePath(); const f = mesh(new THREE.ShapeGeometry(q, 14).rotateZ(Math.PI / 2).rotateY(Math.PI), mt, s > 0 ? 'impeller' : 'turbine', null, h); f.scale.x = -s; }
    disc(.5, .22, .26, M.alu, 'stator', null, STA); const lock = [disc(1.12, .7, .05, M.friction, 'lockup', V(-.43, 0, 0), TU)]; anchor('tcc', conv, V(-3.0, .9, .3));
    /* gruppo d'ingresso */
    const frame = (p, x) => { const g = new THREE.Group(); g.position.x = x; p.add(g); return g; }, xf = -1.15, xr = .55;
    const ringF = frame(fr, xf), carF = frame(fr, xf), sunF = frame(fr, xf); ringGear(71, .26, M.bluish, 'frontset', ringF, m, 1.02); gear(37, .3, 0, M.gear, 'frontset', sunF, m); const plF = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, g = gear(17, .24, 0, M.straw, 'frontset', carF, m); g.position.set(0, Math.cos(a) * 54 * m / 2 * 1, Math.sin(a) * 54 * m / 2); plF.push(g); mesh(cylX(.06, .42, 14), M.steel, 'frontset', g.position.clone(), carF); } disc(.85, .1, .05, M.straw, 'frontset', V(.2, 0, 0), carF);
    const inS = frame(sh, 0); shaft(inS, .13, -2.6, 1.7, M.bluish, 'inshaft');
    /* Ravigneaux: solare grande e piccolo, satelliti lunghi e corti, corona = uscita */
    const s1 = frame(rv, xr - .22), s2 = frame(rv, xr + .2), car = frame(rv, xr), ring = frame(rv, xr + .1); gear(36, .26, 0, M.forged, 'rav', s1, m); gear(30, .3, 0, M.bluish, 'rav', s2, m); ringGear(84, .3, M.straw, 'rav', ring, m, 1.22); const L3 = [], S3 = []; for (let i = 0; i < 3; i++) { const a = i * TAU / 3, b = a + 46 * D, l = gear(24, .8, 0, M.gear, 'rav', car, m), c = gear(20, .3, 0, M.steel, 'rav', car, m); l.position.set(0, Math.cos(a) * 30 * m, Math.sin(a) * 30 * m); c.position.set(.2, Math.cos(b) * 25 * m, Math.sin(b) * 25 * m); L3.push(l); S3.push(c); for (const g of [l, c]) mesh(cylX(.055, 1.05, 14), M.steel, 'rav', V(0, g.position.y, g.position.z), car); } disc(1.0, .16, .05, M.gear, 'rav', V(-.48, 0, 0), car);
    const oS = frame(op, 0); shaft(oS, .2, 1.75, 2.9, M.straw, 'outshaft'); disc(.55, .1, .14, M.straw, 'outshaft', V(2.85, 0, 0), oS); disc(1.22, .2, .06, M.straw, 'outshaft', V(1.72, 0, 0), oS); mesh(new THREE.CylinderGeometry(1.2, 1.2, .8, 40, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), ds(M.straw), 'outshaft', V(1.32, 0, 0), oS);
    const pack = (id, x, ro, ri) => { packs[id] = []; for (let i = 0; i < 6; i++) packs[id].push(disc(ro, ri, .03, i % 2 ? M.steel : M.friction, 'pack' + id, V(x + i * .05, 0, 0), pk)); anchor('pack-' + id, pk, V(x + .12, ro * .75, ro * .66)); }; pack('A', -.72, .62, .36); pack('B', -.72, 1.0, .72); pack('C', -.32, 1.36, 1.08); pack('D', .98, 1.4, 1.27); pack('E', 1.2, .62, .3);
    mesh(box(3.0, .36, 1.7, .07), M.alu, 'valve', V(.2, -1.72, 0), vb); for (let i = 0; i < 7; i++) mesh(cylZ(.11, .4), M.steel, 'valve', V(-1 + i * .4, -1.74, .98), vb); mesh(box(3.3, .28, 2.0, .1), M.pan, 'valve', V(.2, -2.1, 0), vb); mesh(box(1.2, .14, .9, .05), M.filter, 'valve', V(-.4, -1.92, 0), vb); anchor('oil', vb, V(.2, -2.1, 1.05));
    shell([[0, 0, 1.36]], -1.85, 1.95); shell([[0, 0, 1.36]], -3.3, -1.85, false, 'bell'); xEnd = 2.9;
    parts = [['case', 'Scatola del cambio', [], 'Prima di aprire, segna livello, colore e odore dell\'olio.'], ['converter', 'Convertitore di coppia', ['case'], 'Contiene ancora olio: tienilo orizzontale.'], ['valve', 'Corpo valvole e coppa', ['case'], 'Lavora in ambiente pulito: un granello di sporco blocca una valvola.'], ['packs', 'Frizioni e freni a dischi', ['case', 'valve'], 'I dischi nuovi vanno immersi nell\'olio prima del montaggio.'], ['front', 'Epicicloidale d\'ingresso e albero', ['converter', 'packs'], 'Controlla i perni dei satelliti.'], ['outshaft', 'Albero di uscita', ['case'], 'Controlla cuscinetto e paraolio.'], ['rav', 'Gruppo Ravigneaux', ['packs', 'outshaft'], 'Due solari e due serie di satelliti: con pochi pezzi si ottengono 6 rapporti.']];
    const R = { e: 0, t: 0, nf: 0, pf: 0, s1: 0, s2: 0, nc: 0, l: 0, c: 0, r: 0 };
    tick = { run(s, dt, k) {
      const w = 6 * dt / k * D, t = s.nIn, g = AUTO[s.gear - 1], q = g || { nr: 0, nc: 0, s1: 0, s2: 0, packs: '' }, n = s.nOut, tr = s.gear ? n / q.nr : t;
      const nf = tr * F, nc = q.nc * tr, a = q.s1 * tr, b = q.s2 * tr; R.e += s.rpm * w; R.t += t * w; R.nf += nf * w; R.pf += (tr - nf) * 71 / 17 * w; R.s1 += a * w; R.s2 += b * w; R.nc += nc * w; R.l -= (a - nc) * 36 / 24 * w; R.c -= (b - nc) * 30 / 20 * w; R.r += n * w;
      T.rotation.x = R.e; TU.rotation.x = inS.rotation.x = ringF.rotation.x = R.t; carF.rotation.x = R.nf; plF.forEach(p => p.rotation.x = R.pf); s1.rotation.x = R.s1; s2.rotation.x = R.s2; car.rotation.x = R.nc; L3.forEach(p => p.rotation.x = R.l); S3.forEach(p => p.rotation.x = R.c); ring.rotation.x = oS.rotation.x = R.r;
      for (const i of 'ABCDE') packs[i].forEach((d, j) => d.material = q.packs.includes(i) ? M.packOn : j % 2 ? M.steel : M.friction); lock[0].material = s.lock ? M.packOn : M.friction; } };
  }

  if (kind === 'cvt') {
    const C = 1.95, tan = Math.tan(19 * D), W = .15, RM = .95, p1 = part('pulley1', 0, 2.1, 0), p2 = part('pulley2', 0, 0, 2.7), bp = part('belt', 0, .2, 2.0), cl = part('clutch', -2.6, 0, 0), E = new THREE.Group(), A1 = new THREE.Group(), A2 = new THREE.Group(); p1.add(A1); const g2 = new THREE.Group(); g2.position.y = -C; p2.add(g2); g2.add(A2); cl.add(E);
    shaft(A1, .16, -2.4, 1.3, M.bluish, 'pulley1'); shaft(A2, .18, -1.5, 1.35, M.straw, 'pulley2'); bearing(-1.35, 0, 0, .42, p1); bearing(1.25, 0, 0, .42, p1); bearing(1.25, 0, 0, .42, g2);
    const half = (par, mat, info) => [-1, 1].map(s => { const g = new THREE.Group(); par.add(g); const f = mesh(new THREE.LatheGeometry([[.16, 0], [RM, RM * tan], [RM + .03, RM * tan + .03], [RM + .03, RM * tan + .14], [.42, .3], [.4, .5], [.16, .5]].map(q => new THREE.Vector2(...q)), 64).rotateZ(-Math.PI / 2), Object.assign(mat.clone(), { side: THREE.DoubleSide }), info, null, g); if (s < 0) g.scale.x = -1; for (let i = 0; i < 6; i++) mesh(cylX(.05, .05, 10), M.dark, info, V(RM * tan + .12, Math.cos(i * 60 * D) * .72, Math.sin(i * 60 * D) * .72), g); return g; });
    const h1 = half(A1, M.bluish, 'pulley1'), h2 = half(A2, M.straw, 'pulley2'); mesh(cylX(.62, .3, 36), M.gear, 'pulley1', V(.98, 0, 0), A1); mesh(cylX(.62, .3, 36), M.gear, 'pulley2', V(-1.05, 0, 0), A2); gear(17, .32, .45, M.straw, 'outshaft', A2).position.x = -1.45;
    const N = 110, eg = box(W * 2 - .03, .15, .05, .02), im = new THREE.InstancedMesh(eg, M.steel, N); im.userData.info = 'cvtbelt'; im.castShadow = true; im.frustumCulled = false; bp.add(im); const bands = [-1, 1].map(s => mesh(new THREE.BufferGeometry(), M.gear, 'cvtbelt', null, bp));
    const len = (a, b) => { const q = Math.asin((b - a) / C); return 2 * C * Math.cos(q) + Math.PI * (a + b) + 2 * q * (b - a); }, L0 = len(.56, .56), solve = i => { let lo = .2, hi = .95; for (let k = 0; k < 22; k++) { const a = (lo + hi) / 2; len(a, a * i) > L0 ? hi = a : lo = a; } return (lo + hi) / 2; };
    const O3 = new THREE.Object3D(); let bphase = 0;
    disc(1.15, .15, .1, M.gear, 'flywheel', V(-3.0, 0, 0), E); mesh(cylX(.95, .32, 48), M.pan, 'flywheel', V(-2.8, 0, 0), E); packs.F = []; for (let i = 0; i < 6; i++) packs.F.push(disc(.8, .4, .035, i % 2 ? M.steel : M.friction, 'packF', V(-2.5 + i * .06, 0, 0), cl)); mesh(new THREE.CylinderGeometry(.86, .86, .4, 40, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), Object.assign(M.gear.clone(), { side: THREE.DoubleSide }), 'packF', V(-2.34, 0, 0), cl);
    const vb = part('valve', 0, 0, 3.4); mesh(box(1.9, 1.1, .3, .07), M.alu, 'valve', V(.1, -.95, 1.45), vb); for (let i = 0; i < 4; i++) mesh(cylZ(.11, .36), M.steel, 'valve', V(-.5 + i * .4, -1.2, 1.75), vb);
    const d = differential(-1.45, V(0, -C, 0)); shell([[0, 0, 1.0], [-C, 0, 1.0], [d.y, d.z, 1.95]], -2.05, 1.5); shell([[0, 0, 1.25], [d.y, d.z, 1.0]], -3.2, -2.05, false, 'bell'); anchor('cone', p1, V(.2, .75, .5)); anchor('belt', bp, V(0, -C / 2, .62)); anchor('oil', root, V(.6, lift + d.y - 1.2, d.z + 1.4)); xEnd = 1.6;
    parts = [['case', 'Scatola del cambio', [], 'L\'olio CVT è specifico: non va mescolato con altri.'], ['clutch', 'Volano e frizione di marcia avanti', ['case'], 'Controlla il colore dei dischi: scuri significa surriscaldati.'], ['valve', 'Corpo valvole', ['case'], 'Regola la pressione che stringe le pulegge.'], ['belt', 'Cinghia metallica', ['case', 'valve'], 'Ha un verso di montaggio, indicato dalla freccia. Le pulegge vanno prima allargate.'], ['pulley1', 'Puleggia conduttrice', ['belt', 'clutch'], 'I coni devono essere lisci: anche un graffio rovina la cinghia nuova.'], ['pulley2', 'Puleggia condotta', ['belt'], 'La molla la tiene chiusa: scaricala con l\'attrezzo.'], ['diff', 'Differenziale', ['case'], 'Controlla il gioco tra corona e pignone.']];
    const A = { e: 0, a: 0, b: 0 };
    tick = { run(s, dt, k) {
      const w = 6 * dt / k * D; A.e += s.rpm * w; A.a += s.nIn * w; A.b += s.nOut * w; E.rotation.x = A.e; A1.rotation.x = A.a; A2.rotation.x = A.b; diffRot[0].rotation.x = -A.b / FINAL;
      const i = s.ratio || 1, r1 = solve(i), r2 = r1 * i; h1.forEach((h, j) => h.position.x = (j ? 1 : -1) * (W - r1 * tan)); h2.forEach((h, j) => h.position.x = (j ? 1 : -1) * (W - r2 * tan));
      const q = Math.asin((r2 - r1) / C), st = C * Math.cos(q), a1 = r1 * (Math.PI - 2 * q), a2 = r2 * (Math.PI + 2 * q), T = 2 * st + a1 + a2; bphase = (bphase + s.nIn * w * r1) % (T / N * 1e6);
      const at = u => { u = ((u % T) + T) % T; // da: puleggia 1, tratto davanti, puleggia 2, tratto dietro
        if (u < a1) { const a = -(Math.PI / 2 - q) + u / r1; return [Math.cos(a) * r1, Math.sin(a) * r1, a]; } u -= a1; const e1 = Math.PI / 2 - q; if (u < st) { const f = u / st; return [THREE.MathUtils.lerp(Math.cos(e1) * r1, -C + Math.cos(e1) * r2, f), THREE.MathUtils.lerp(Math.sin(e1) * r1, Math.sin(e1) * r2, f), e1]; } u -= st;
        if (u < a2) { const a = e1 + u / r2; return [-C + Math.cos(a) * r2, Math.sin(a) * r2, a]; } u -= a2; const f = u / st; return [THREE.MathUtils.lerp(-C + Math.cos(-e1) * r2, Math.cos(-e1) * r1, f), THREE.MathUtils.lerp(Math.sin(-e1) * r2, Math.sin(-e1) * r1, f), -e1]; };
      for (let n = 0; n < N; n++) { const [y, z, a] = at(n / N * T + bphase); O3.position.set(0, y, z); O3.rotation.x = a; O3.updateMatrix(); im.setMatrixAt(n, O3.matrix); } im.instanceMatrix.needsUpdate = true;
      packs.F.forEach((m, j) => m.material = s.gear ? M.packOn : j % 2 ? M.steel : M.friction); } };
  }
  parts = parts.map(([id, name, deps, note]) => ({ id, name, deps, note }));

  /* banco di sostegno */
  const top = kind === 'auto' ? -2.35 : -2.5; for (const x of [-1.5, 1.5]) { mesh(box(.2, -top * -1 + 3.4 + 0, .2, .03), M.stand, null, V(x, (GR + top) / 2, -.6), root).scale.y = 1; mesh(box(.24, .16, 4.2, .03), M.stand, null, V(x, GR + .1, -.6), root); }
  for (const z of [-2.2, 1]) mesh(box(3.6, .16, .2, .03), M.stand, null, V(0, top, z), root); for (const x of [-1.5, 1.5]) mesh(box(.2, .16, 3.4, .03), M.stand, null, V(x, top, -.6), root);

  const off = new Set(), amt = {};
  const api = {
    group: root, pts, parts, off, amt, mv, st, kind, length: 5.4, reach: () => off.size > 1 ? 9.5 : 7, shift: () => off.size > 1 ? -1.4 : 0,
    setOff(id, v) { v ? off.add(id) : off.delete(id); st.case = !off.has('case'); api.set({}); },
    set(o) { Object.assign(st, o); const g = st.section && !off.has('case') || off.has('case') && off.size > 1; caseMeshes.forEach(m => { m.material = g ? M.ghost : M.alu; m.castShadow = !g; }); },
    update(s, dt, slow) { tick.run(s, dt, slow); const k = 1 - Math.exp(-dt * 5); for (const m of parts) { const t = off.has(m.id) ? 1 : 0, a = amt[m.id] ?? 0; amt[m.id] = Math.abs(t - a) < .002 ? t : a + (t - a) * k; } for (const m of mv) m.g.position.copy(m.v).multiplyScalar(amt[m.id] ?? 0); },
    dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); root.removeFromParent(); }
  };
  api.set({}); return api;
}
const GR = -3.5;
