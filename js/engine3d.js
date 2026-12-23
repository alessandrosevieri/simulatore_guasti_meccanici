// Motore 3D parametrico: in linea o a V, costruito interamente da codice.
// Unità: 1 = 10 cm. X = asse dell'albero motore, Y = alto, Z = davanti. Origine sull'asse dell'albero.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { M } from './materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D = Math.PI / 180;
const PITCH = .95, BORE = .4, THROW = .43, ROD = 1.45, DECK = 2.6, TILT = .306;

export const LAYOUTS = {
  i3: { name: '3 in linea', n: 3, order: [1, 2, 3], banks: [{ beta: 0, cyl: [1, 2, 3], dx: 0 }] },
  i4: { name: '4 in linea', n: 4, order: [1, 3, 4, 2], banks: [{ beta: 0, cyl: [1, 2, 3, 4], dx: 0 }] },
  v6: { name: '6 a V (60°)', n: 6, order: [1, 2, 3, 4, 5, 6], banks: [{ beta: 30, cyl: [1, 3, 5], dx: -.11 }, { beta: -30, cyl: [2, 4, 6], dx: .11 }] }
};

/* ---------- aiuti ---------- */
export function mesh(geo, mat, info, pos, parent) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
  if (info) m.userData.info = info; if (pos) m.position.copy(pos); if (parent) parent.add(m); return m;
}
export const box = (w, h, d, r = .06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cyl = (r, h, s = 32, r2 = r) => new THREE.CylinderGeometry(r, r2, h, s);
export const cylX = (r, h, s = 32, r2 = r) => cyl(r, h, s, r2).rotateZ(Math.PI / 2);
export const cylZ = (r, h, s = 32, r2 = r) => cyl(r, h, s, r2).rotateX(Math.PI / 2);
export function tube(pts, r, mat, info, parent, ribs = 0) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .5), len = c.getLength();
  const seg = Math.max(24, Math.round(len * (ribs ? 26 : 9))), rad = 14;
  const g = new THREE.TubeGeometry(c, seg, r, rad);
  if (ribs) {
    const p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i <= seg; i++) { const a = Math.sin(i / seg * len * ribs * Math.PI * 2) * r * .09; for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.setXYZ(k, p.getX(k) + nn.getX(k) * a, p.getY(k) + nn.getY(k) * a, p.getZ(k) + nn.getZ(k) * a); } }
    g.computeVertexNormals();
  }
  return mesh(g, mat, info, null, parent);
}
export function clamp(at, dir, r, parent) {
  const t = mesh(new THREE.TorusGeometry(r, .035, 8, 28), M.steel, null, at, parent);
  t.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize()); return t;
}
export function bolt(at, dir, r, parent) {
  const b = mesh(cyl(r, r * .9, 6), M.steel, null, at, parent);
  b.quaternion.setFromUnitVectors(V(0, 1, 0), dir); return b;
}

// involucro convesso di più pulegge: dà il percorso di una cinghia. circles: [y, z, r]
export function hull(circles, extra = 0) {
  const pts = []; circles.forEach(([y, z, r]) => { for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; pts.push([z + (r + extra) * Math.cos(a), y + (r + extra) * Math.sin(a)]); } });
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = P => { const h = []; for (const p of P) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return half(pts).concat(half([...pts].reverse()));         // [z, y], antiorario
}
function belt(circles, x, w, th, mat, info, parent) {
  const h = hull(circles, th / 2), n = h.length, pos = [], uv = [], idx = []; let L = 0;
  for (let i = 0; i <= n; i++) {
    const p = h[i % n], a = h[(i - 1 + n) % n], b = h[(i + 1) % n];
    const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty), nz = ty / l, ny = -tx / l;
    if (i) L += Math.hypot(p[0] - h[i - 1][0], p[1] - h[i - 1][1]);
    for (const [s, q] of [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]]) { pos.push(x + s * w / 2, p[1] + ny * q * th / 2, p[0] + nz * q * th / 2); uv.push(L * 9, s * .5 + .5); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g = g.toNonIndexed(); g.computeVertexNormals();
  return mesh(g, mat, info, null, parent);
}
function pulley(r, w, mat, info, parent, at, teeth) {
  const g = new THREE.Group(); g.position.copy(at); parent.add(g);
  mesh(cylX(r, w, 48), mat, info, null, g);
  for (const s of [-1, 1]) mesh(cylX(r + .025, .025, 48), mat, info, V(s * w / 2, 0, 0), g);
  mesh(cylX(r * .3, w + .1, 24), M.steel, info, null, g);
  // fori: rendono visibile la rotazione
  const k = r > .3 ? 5 : 3; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2; mesh(cylX(r * .17, w + .065, 16), M.dark, info, V(0, Math.cos(a) * r * .62, Math.sin(a) * r * .62), g); }
  if (teeth) mesh(box(w * .3, .1, .03, .01), M.mark, info, V(-w / 2 - .02, r * .85, 0), g);
  return g;
}

// mezzo blocco cilindri: side -1 dietro, +1 davanti (la faccia di taglio è a z = 0)
function halfBlock(xs, L, y0, h, side, depth) {
  const s = new THREE.Shape(), d = -side * depth;
  s.moveTo(-L / 2, 0); for (const x of xs) { s.lineTo(x - BORE, 0); s.absarc(x, 0, BORE, Math.PI, side < 0 ? 0 : 2 * Math.PI, side < 0); }
  s.lineTo(L / 2, 0); s.lineTo(L / 2, d); s.lineTo(-L / 2, d); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 }).rotateX(-Math.PI / 2).translate(0, y0, 0);
}

/* ---------- costruzione ---------- */
export function buildEngine(kind, diesel) {
  const lay = LAYOUTS[kind], pb = lay.banks[0].cyl.length, L = pb * PITCH + .5, xL = -L / 2, xR = L / 2, isV = lay.banks.length > 1;
  const root = new THREE.Group(), pts = {}, spin = [], pistons = [], valves = [], lifters = [];
  const layer = { front: new THREE.Group(), cut: new THREE.Group(), manifolds: new THREE.Group(), bay: new THREE.Group(), timingBelt: new THREE.Group(), timingCover: new THREE.Group(), acc: new THREE.Group() };
  Object.values(layer).forEach(g => root.add(g));
  const mv = [];                                   // pezzi smontabili: gruppo, identificativo, spostamento nell'esploso
  const part = (id, parent, x, y, z) => { const g = new THREE.Group(); parent.add(g); mv.push({ g, id, v: V(x, y, z) }); return g; };
  const pn = part('pan', root, 0, -1.05, 0), fg = part('filter', layer.front, 0, -.5, 1.3), op = part('oilpump', root, -.62, 0, 0);
  const ig = part('intake', layer.manifolds, 0, isV ? 3.4 : .5, isV ? 0 : 2.7), eg = [];
  const covers = [], heads = [], headSkins = [], fronts = [layer.front], cuts = [layer.cut];
  const xs = [...Array(pb)].map((_, i) => (i - (pb - 1) / 2) * PITCH);
  const anchor = (id, parent, p) => { const o = new THREE.Object3D(); o.position.copy(p); parent.add(o); pts[id] = o; };
  const step = 720 / lay.n;

  /* parte bassa del basamento */
  const W = .98;
  for (const s of [-1, 1]) {
    const g = s > 0 ? layer.front : root;
    mesh(box(L, 1.62, .16, .04), M.iron, 'block', V(0, .37, s * (W - .08)), g);
    for (let i = 0; i <= pb; i++) mesh(box(.07, 1.3, .1, .02), M.iron, 'block', V(xL + .12 + i * (L - .24) / pb, .37, s * (W + .03)), g);
    mesh(box(L - .1, .09, .1, .02), M.iron, 'block', V(0, .75, s * (W + .03)), g);
    mesh(box(L + .06, .12, .2, .02), M.iron, 'block', V(0, -.4, s * (W - .02)), g);
    for (let i = 0; i < pb * 2 + 1; i++) bolt(V(xL + .15 + i * (L - .3) / (pb * 2), -.5, s * (W + .02)), V(0, -1, 0), .05, g);
    for (let i = 0; i <= pb; i++) {
      const x = xL + .06 + i * (L - .12) / pb;
      const sh = new THREE.Shape(); const e = s * .9; sh.moveTo(0, -.42); sh.lineTo(e, -.42); sh.lineTo(e, 1.15); sh.lineTo(0, 1.15); sh.lineTo(0, .2); sh.absarc(0, 0, .2, Math.PI / 2, -Math.PI / 2, s > 0); sh.closePath();
      const wb = mesh(new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(.05, 0, 0), M.iron, 'block', V(x, 0, 0), g);
      if (s < 0) wb.receiveShadow = true;
    }
  }
  /* coppa, filtro, asta */
  mesh(box(L - .05, .34, 1.9, .1), M.pan, 'oilpan', V(0, -.62, 0), pn);
  mesh(box(L * .62, .62, 1.6, .16), M.pan, 'oilpan', V(L * .1, -.98, 0), pn);
  bolt(V(L * .3, -1.2, .82), V(0, 0, 1), .1, pn);
  const fx = isV ? .55 : xR - 1.35;
  mesh(cylZ(.36, .16), M.alu, 'oilfilter', V(fx, .1, W + .1), layer.front);
  mesh(cylZ(.33, .8), M.filter, 'oilfilter', V(fx, .1, W + .55), fg);
  mesh(cylZ(.3, .06), M.filter, 'oilfilter', V(fx, .1, W + .97), fg);
  mesh(cylZ(.1, .3, 6), M.brass, 'oilpump', V(fx - .55, .42, W + .15), layer.front);
  mesh(box(.2, .2, .24, .04), M.plastic, 'oilpump', V(fx - .55, .42, W + .38), layer.front);
  anchor('oil-pressure', root, V(fx - .55, .42, W + .5));
  mesh(cylX(.36, .2, 40), M.alu, 'oilpump', V(xL + .1, 0, 0), op); mesh(cylX(.27, .24, 9), M.forged, 'oilpump', V(xL + .1, 0, 0), op); mesh(box(.14, .5, .3, .04), M.alu, 'oilpump', V(xL + .12, -.42, 0), op);
  tube([V(xL + .55, .3, W + .06), V(xL + .5, 1.6, W + .16), V(xL + .42, 2.9, 1.28)], .035, M.steel, 'dipstick', layer.front);
  mesh(new THREE.TorusGeometry(.13, .035, 10, 24), M.yellow, 'dipstick', V(xL + .42, 3.05, 1.3), layer.front);

  /* albero motore */
  const crankM = part('crank', root, L + 1.5, 0, 0), crank = new THREE.Group(); crankM.add(crank);
  mesh(cylX(.17, L + .5), M.machined, 'crank', V(-.1, 0, 0), crank);
  const pins = [];
  lay.banks.forEach(b => b.cyl.forEach((c, i) => pins.push({ x: xs[i] + b.dx, phi: b.beta - lay.order.indexOf(c) * step })));
  for (const p of pins) {
    const g = new THREE.Group(); g.position.x = p.x; g.rotation.x = p.phi * D; crank.add(g);
    mesh(cylX(.16, isV ? .22 : .3), M.machined, 'crank', V(0, THROW, 0), g);
    const sh = new THREE.Shape(); sh.moveTo(-.18, .5); sh.absarc(0, THROW, .21, Math.PI * .85, Math.PI * .15, true); sh.lineTo(.3, -.1); sh.absarc(0, -.1, .52, 0, Math.PI, true); sh.closePath();
    const wg = new THREE.ExtrudeGeometry(sh, { depth: .085, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }).rotateY(-Math.PI / 2);
    for (const s of isV ? [p.phi && 1] : [-1, 1]) mesh(wg, M.forged, 'crank', V((s || 1) * (isV ? .15 : .22) + .042, 0, 0), g);
  }
  /* volano */
  const fly = new THREE.Group(); fly.position.x = xR + .26; part('flywheel', crank, 1.3, 0, 0).add(fly);
  mesh(cylX(.98, .16, 72), M.machined, 'flywheel', null, fly); mesh(cylX(1.03, .08, 72), M.gear, 'flywheel', V(-.05, 0, 0), fly);
  mesh(cylX(.35, .2, 40), M.forged, 'flywheel', V(.02, 0, 0), fly);
  for (let i = 0; i < 6; i++) bolt(V(.13, Math.cos(i * 60 * D) * .24, Math.sin(i * 60 * D) * .24), V(1, 0, 0), .05, fly);
  for (let i = 0; i < 8; i++) mesh(cylX(.05, .19, 14), M.dark, 'flywheel', V(0, Math.cos(i * 45 * D) * .75, Math.sin(i * 45 * D) * .75), fly);

  /* bancate */
  const tx = xL - .18, tCirc = [[0, 0, .23]], camPulleys = [];
  lay.banks.forEach((b, bi) => {
    const bank = new THREE.Group(); bank.rotation.x = b.beta * D; bank.position.x = b.dx; root.add(bank);
    const front = new THREE.Group(), cut = new THREE.Group(); bank.add(front, cut); fronts.push(front); cuts.push(cut);
    const y0 = 1.12, h = DECK - y0;
    mesh(halfBlock(xs, L, y0, h, -1, .92), M.iron, 'block', null, bank);
    mesh(halfBlock(xs, L, y0, h, 1, .92), M.iron, 'block', null, front);
    // canne lucide e facce di taglio colorate, come nei motori sezionati da laboratorio
    for (const x of xs) mesh(new THREE.CylinderGeometry(BORE - .004, BORE - .004, h, 32, 1, true, Math.PI / 2, Math.PI).translate(0, y0 + h / 2, 0), M.liner, 'block', V(x, 0, 0), bank);
    const edges = [-L / 2, ...xs.flatMap(x => [x - BORE, x + BORE]), L / 2];
    for (let i = 0; i < edges.length; i += 2) {
      const w = edges[i + 1] - edges[i], c = (edges[i] + edges[i + 1]) / 2;
      mesh(box(w, h, .02, .004), M.cut, 'block', V(c, y0 + h / 2, .002), cut);
      if (w > .1) mesh(box(w * .5, h * .62, .02, .02), M.water, 'block', V(c, DECK - h * .4, .008), cut);
    }
    for (const s of [-1, 1]) { const g = s > 0 ? front : bank; for (let i = 0; i < pb; i++) mesh(cylZ(.13, .05), M.steel, 'block', V(xs[i], 1.75, s * .94), g); mesh(box(L - .2, .08, .08, .02), M.iron, 'block', V(0, 2.42, s * .95), g); }

    /* pistoni e bielle */
    const pz = isV && b.beta < 0 ? -3 : isV ? 3 : 2.6, ba = -b.beta * D, pg = part('pistons', bank, 0, -.3 * Math.cos(ba) - pz * Math.sin(ba), -.3 * Math.sin(ba) + pz * Math.cos(ba));
    b.cyl.forEach((c, i) => {
      const p = new THREE.Group(); p.position.x = xs[i]; pg.add(p);
      mesh(cyl(BORE - .014, .5, 40), M.piston, 'piston', V(0, .02, 0), p);
      for (let k = 0; k < 3; k++) mesh(cyl(BORE - .006, k === 2 ? .045 : .028, 40), k === 2 ? M.steel : M.forged, 'piston', V(0, .2 - k * .075, 0), p);
      if (diesel) mesh(cyl(.17, .02, 28), M.dark, 'piston', V(0, .272, 0), p); else for (const z of [-.18, .18]) mesh(cyl(.13, .012, 24), M.dark, 'piston', V(0, .27, z), p);
      mesh(cylX(.085, .6), M.machined, 'piston', V(0, -.05, 0), p);
      const r = new THREE.Group(); r.position.x = xs[i]; pg.add(r);
      mesh(box(.12, ROD - .4, .16, .03), M.forged, 'rod', V(0, ROD / 2, 0), r); mesh(box(.06, ROD - .45, .2, .02), M.forged, 'rod', V(0, ROD / 2, 0), r);
      mesh(cylX(.23, isV ? .16 : .22), M.forged, 'rod', null, r); mesh(cylX(.14, .2), M.forged, 'rod', V(0, ROD, 0), r);
      for (const z of [-.2, .2]) bolt(V(0, -.12, z), V(0, -1, 0), .04, r);
      pistons.push({ p, r, off: lay.order.indexOf(c) * step });
    });

    /* testata */
    const hd = part('head', bank, 0, 1.55, 0); heads.push(hd); const vg = part('valves', hd, 0, -1.15, 0), cg = part('cams', hd, 0, 1.2, 0), sg = part('plugs', hd, 0, 1.25, 0);
    mesh(box(L + .02, .035, 1.86, .01), M.gasket, 'head', V(0, DECK + .02, 0), hd);
    const skin = [mesh(box(L, .84, 1.84, .05), M.alu, 'head', V(0, DECK + .46, 0), hd)]; headSkins.push(...skin);
    for (const s of [-1, 1]) { skin.push(mesh(box(L, .28, .1, .03), M.alu, 'head', V(0, DECK + .98, s * .87), hd), mesh(box(.1, .28, 1.7, .03), M.alu, 'head', V(s * (L / 2 - .05), DECK + .98, 0), hd)); headSkins.push(...skin.slice(-2)); }
    for (let i = 0; i <= pb; i++) for (const z of [-.72, .72]) bolt(V(xL + .16 + i * (L - .32) / pb, DECK + .9, z), V(0, 1, 0), .07, hd);
    b.cyl.forEach((c, i) => {
      const off = lay.order.indexOf(c) * step;
      mesh(cyl(.07, .3, 16), M.steel, 'plug', V(xs[i], DECK + .03, 0), sg); mesh(cyl(.09, .1, 6), M.steel, 'plug', V(xs[i], DECK + .24, 0), sg);
      mesh(cyl(.055, .5, 16), diesel ? M.steel : M.ceramic, 'plug', V(xs[i], DECK + .54, 0), sg); mesh(cyl(.14, .36, 20, .14), M.alu, 'plug', V(xs[i], DECK + .92, 0), hd);
      mesh(cyl(.105, .02, 20), M.dark, 'plug', V(xs[i], DECK + 1.105, 0), hd);
      anchor('sparkplug-' + c, hd, V(xs[i], DECK + 1.2, 0)); anchor('valve-' + c, hd, V(xs[i] + .2, DECK + 1.12, .56));
      for (const s of [-1, 1]) for (const dx of [-.2, .2]) {
        const v = new THREE.Group(); v.position.set(xs[i] + dx, DECK + .05, s * .2); v.rotation.x = s * TILT; vg.add(v);
        const m = new THREE.Group(); v.add(m);
        mesh(cyl(.05, .07, 28, .155), M.steel, 'valve', V(0, .02, 0), m); mesh(cyl(.028, .82, 12), M.machined, 'valve', V(0, .42, 0), m); mesh(cyl(.125, .16, 28), M.machined, 'valve', V(0, .85, 0), m);
        const sp = []; for (let k = 0; k <= 60; k++) sp.push(V(Math.cos(k / 60 * 10 * Math.PI) * .08, .42 + k / 60 * .36, Math.sin(k / 60 * 10 * Math.PI) * .08));
        mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 90, .014, 6), M.forged, 'valve', null, v);
        valves.push({ m, off, c: s > 0 ? 470 : 250 });       // davanti aspirazione, dietro scarico
      }
    });
    const lobe = new THREE.Shape(); lobe.absarc(0, 0, .13, Math.PI * .95, Math.PI * .05 + Math.PI * 2, false); lobe.lineTo(.055, .23); lobe.absarc(0, .215, .057, .2, Math.PI - .2, false); lobe.closePath();
    const lg = new THREE.ExtrudeGeometry(lobe, { depth: .13, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -.065).rotateY(-Math.PI / 2);
    for (const s of [-1, 1]) {
      const cam = new THREE.Group(); cam.position.set(0, DECK + 1.07, s * .52); cg.add(cam);
      mesh(cylX(.085, L + .3), M.machined, 'cam', V(-.15, 0, 0), cam);
      b.cyl.forEach((c, i) => { for (const dx of [-.2, .2]) { const l = mesh(lg, M.machined, 'cam', V(xs[i] + dx, 0, 0), cam); l.rotation.x = Math.PI + s * TILT - (lay.order.indexOf(c) * step + (s > 0 ? 470 : 250)) / 2 * D; } });
      for (let i = 0; i <= pb; i++) { const x = xL + .15 + i * (L - .3) / pb; mesh(box(.12, .14, .34, .03), M.alu, 'cam', V(x, DECK + 1.15, s * .52), cg); }
      spin.push({ o: cam, k: .5, cam: true });
      const a = b.beta * D, y = DECK + 1.07, z = s * .52, Y = y * Math.cos(a) - z * Math.sin(a), Z = y * Math.sin(a) + z * Math.cos(a);
      tCirc.push([Y, Z, .46]); const pl = pulley(.46, .24, M.gear, 'timing', layer.timingBelt, V(tx, Y, Z), true); spin.push({ o: pl, k: .5, cam: true });
    }

    /* copritestata con bobine */
    const cv = part('cover', hd, 0, 2.7, 0); covers.push(cv);
    mesh(box(L - .02, .46, 1.8, .13), M.cover, 'cover', V(0, DECK + 1.34, 0), cv); mesh(box(L + .04, .07, 1.88, .02), M.cover, 'cover', V(0, DECK + 1.14, 0), cv);
    for (const z of [-.55, .55]) for (let i = 0; i < 3; i++) mesh(box(L - .5, .04, .06, .015), M.cover, 'cover', V(0, DECK + 1.58, z + (i - 1) * .14), cv);
    mesh(cyl(.2, .14, 24), M.plastic, 'cover', V(xR - .32, DECK + 1.63, -.5), cv); mesh(box(.34, .07, .08, .02), M.plastic, 'cover', V(xR - .32, DECK + 1.73, -.5), cv);
    for (let i = 0; i < pb * 2; i++) for (const z of [-.88, .88]) bolt(V(xL + .2 + i * (L - .4) / (pb * 2 - 1), DECK + 1.2, z), V(0, 1, 0), .045, cv);
    b.cyl.forEach((c, i) => {
      if (diesel) { mesh(cyl(.1, .42, 6), M.steel, 'coil', V(xs[i], DECK + 1.72, 0), cv); mesh(box(.22, .16, .2, .03), M.plastic, 'coil', V(xs[i], DECK + 1.9, .06), cv); }
      else { mesh(box(.34, .2, .5, .05), M.plastic, 'coil', V(xs[i], DECK + 1.64, .02), cv); mesh(box(.2, .14, .2, .02), M.conn, 'coil', V(xs[i], DECK + 1.64, .34), cv); bolt(V(xs[i], DECK + 1.76, -.14), V(0, 1, 0), .05, cv); }
      tube([V(xs[i], DECK + (diesel ? 1.92 : 1.64), diesel ? .14 : .42), V(xs[i] + .04, DECK + 1.72, .62), V(xs[i] + .16, DECK + 1.68, .72)], .028, M.loom, 'coil', cv);
    });
    tube([V(xL + .2, DECK + 1.67, .74), V(0, DECK + 1.7, .75), V(xR - .1, DECK + 1.67, .74), V(xR + .3, DECK + 1.4, .7)], .055, M.loom, 'coil', cv, 5);
    if (diesel) { // rail comune
      const rz = isV ? -b.beta / 30 * .98 : 1.02; mesh(cylX(.09, L - .4), M.steel, 'plug', V(0, DECK + 1.5, rz), cv);
      b.cyl.forEach((c, i) => tube([V(xs[i] + .12, DECK + 1.5, rz), V(xs[i] + .12, DECK + 1.85, rz * .7), V(xs[i] + .02, DECK + 1.84, .02)], .025, M.steel, 'plug', cv));
    }

    /* collettori */
    const frame = p => { const g = new THREE.Group(); g.rotation.copy(bank.rotation); g.position.copy(bank.position); p.add(g); return g; };
    const ex = isV ? Math.sign(b.beta) : -1;               // lato scarico: esterno nei V, dietro negli in linea
    const mE = frame(part('exhaust', layer.manifolds, 0, 0, ex * 2.5)), mI = frame(ig);
    mesh(box(L - .15, .5, .09, .03), M.exhaust, 'exhaust', V(0, DECK + .45, ex * .97), mE);
    for (const x of xs) tube([V(x, DECK + .45, ex * .95), V(x * .92, DECK + .42, ex * 1.35), V(x * .55, DECK - .3, ex * 1.6), V(x * .12, DECK - 1.25, ex * 1.55)], .165, M.exhaust, 'exhaust', mE);
    mesh(cyl(.3, .5, 32, .2), M.exhaust, 'exhaust', V(0, DECK - 1.5, ex * 1.55), mE);
    if (!isV) {
      for (const x of xs) { mesh(box(.5, .46, .1, .04), M.plastic, 'intake', V(x, DECK + .45, .98), mI); tube([V(x, DECK + .45, 1), V(x, DECK + .5, 1.35), V(x, DECK + .95, 1.75), V(x, DECK + .55, 2.12), V(x, DECK + .1, 1.95)], .18, M.plastic, 'intake', mI); }
      const pl = mesh(new THREE.CapsuleGeometry(.33, L - .7, 8, 28).rotateZ(Math.PI / 2), M.plastic, 'intake', V(.05, DECK + .02, 1.85), mI); pl.scale.set(1, .95, 1.05);
    }
  });
  let throttle = V(xR + .1, DECK + .02, 1.85);
  if (isV) {
    const y = 4.55; mesh(new THREE.CapsuleGeometry(.42, L - .7, 8, 28).rotateZ(Math.PI / 2), M.plastic, 'intake', V(0, y, 0), ig).scale.set(1, .7, 1.4);
    for (const b of lay.banks) for (const x of xs) { const a = b.beta * D, s = Math.sign(b.beta), f = (yy, zz) => V(x + b.dx, yy * Math.cos(a) - zz * Math.sin(a), yy * Math.sin(a) + zz * Math.cos(a)); tube([f(DECK + .5, -s * .9), f(DECK + .7, -s * 1.2), V(x + b.dx, 3.9, s * .12), V(x + b.dx, y, s * .2)], .17, M.plastic, 'intake', ig); }
    throttle = V(xR + .15, y, 0);
  }
  mesh(cylX(.27, .3), M.alu, 'intake', throttle, ig); mesh(box(.24, .5, .34, .05), M.plastic, 'intake', throttle.clone().add(V(0, -.3, .1)), ig);

  /* distribuzione */
  const cp = pulley(.23, .24, M.gear, 'timing', layer.timingBelt, V(tx, 0, 0), true); spin.push({ o: cp, k: 1 });
  const tb = belt(tCirc, tx, .2, .05, M.timingBelt, 'timing', layer.timingBelt);
  const hl = hull(tCirc); // tenditore sul ramo lento (dietro)
  let best = null; hl.forEach((p, i) => { const q = hl[(i + 1) % hl.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if ((p[0] + q[0]) / 2 < 0 && (!best || l > best.l)) best = { l, p, q }; });
  { const { p, q, l } = best, nz = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l, r = .2; const t = pulley(r, .22, M.machined, 'tensioner', layer.timingBelt, V(tx, (p[1] + q[1]) / 2 + ny * (r + .05), (p[0] + q[0]) / 2 + nz * (r + .05))); spin.push({ o: t, k: -1.1 }); }
  { const h = hull(tCirc, .14), s = new THREE.Shape(h.map(([z, y]) => new THREE.Vector2(z, y))); const g = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }).rotateY(-Math.PI / 2);
    mesh(g, M.plastic, 'timingcover', V(tx + .16, 0, 0), layer.timingCover);
    for (let i = 0; i < h.length; i += Math.ceil(h.length / 9)) bolt(V(tx - .18, h[i][1] * .97, h[i][0] * .97), V(-1, 0, 0), .05, layer.timingCover); }

  /* cinghia servizi, alternatore, pompa acqua */
  const ax = xL - .62, al = isV ? [-.05, 2.0] : [.95, 1.75], wp = isV ? [1.75, .0] : [1.55, -.35], ac = isV ? [-.95, 1.35] : [-.35, 1.65];
  const dam = pulley(.42, .22, M.pulley, 'accbelt', layer.acc, V(ax, 0, 0)); spin.push({ o: dam, k: 1 });
  const ap = pulley(.18, .22, M.pulley, 'alternator', layer.acc, V(ax, ...al)); spin.push({ o: ap, k: 2.3 });
  const wpp = pulley(.3, .22, M.pulley, 'waterpump', layer.acc, V(ax, ...wp)); spin.push({ o: wpp, k: 1.4 });
  const acp = pulley(.27, .22, M.pulley, 'accbelt', layer.acc, V(ax, ...ac)); spin.push({ o: acp, k: 1.55 });
  const ab = belt([[0, 0, .42], [...al, .18], [...wp, .3], [...ac, .27]], ax, .17, .04, M.accBelt, 'accbelt', layer.acc);
  mesh(cylX(.44, .85, 40), M.alu, 'alternator', V(ax + .62, ...al), layer.acc); mesh(cylX(.46, .3, 40), M.forged, 'alternator', V(ax + .62, ...al), layer.acc);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; for (const s of [-1, 1]) mesh(box(.02, .2, .06, .01), M.dark, 'alternator', V(ax + .62 + s * .425, al[0] + Math.cos(a) * .3, al[1] + Math.sin(a) * .3), layer.acc).rotation.x = a; }
  mesh(box(.3, .16, .7, .04), M.alu, 'alternator', V(ax + .75, al[0] + .3, al[1] - .5), layer.acc);
  mesh(cylX(.36, .9, 36), M.alu, 'accbelt', V(ax + .65, ...ac), layer.acc);
  mesh(cylX(.36, .42, 36), M.alu, 'waterpump', V(ax + .3, ...wp), layer.acc); mesh(cylX(.14, .5), M.steel, 'waterpump', V(ax + .05, ...wp), layer.acc);
  anchor('crank-axial', root, V(ax - .22, 0, 0));
  bolt(V(ax - .16, 0, 0), V(-1, 0, 0), .12, crank);

  /* termostato e cambio (presenti solo in vettura) */
  const th = isV ? V(xR + .22, 3.05, 1.5) : V(xR + .22, 3.1, .35);
  mesh(box(.4, .42, .42, .1), M.alu, 'thermostat', th, ig); mesh(cylZ(.2, .34), M.alu, 'thermostat', th.clone().add(V(.05, .05, .3)), ig);
  mesh(cylX(1.12, .5, 48, 1.18), M.alu, 'gearbox', V(xR + .45, -.05, 0), layer.bay);
  mesh(cylX(.8, .9, 40, 1.08), M.alu, 'gearbox', V(xR + 1.1, -.1, -.1), layer.bay); mesh(box(1.3, 1.5, 1.5, .25), M.alu, 'gearbox', V(xR + 1.6, -.15, -.2), layer.bay);
  mesh(cylX(.62, .5, 36), M.alu, 'gearbox', V(xR + 2.35, -.1, -.15), layer.bay); mesh(cylX(.55, 1.2, 36), M.alu, 'gearbox', V(xR + .9, -.7, -1.1), layer.bay);
  for (let i = 0; i < 5; i++) mesh(box(1.1, .05, 1.56, .02), M.alu, 'gearbox', V(xR + 1.6, -.7 + i * .28, -.2), layer.bay);
  for (let i = 0; i < 10; i++) { const a = i * 36 * D; bolt(V(xR + .72, Math.cos(a) * 1.1 - .05, Math.sin(a) * 1.1), V(1, 0, 0), .06, layer.bay); }

  /* cavalletto da banco */
  const stand = new THREE.Group(); root.add(stand);
  for (const z of [-1.5, 1.5]) { mesh(box(L + 1.2, .2, .2, .03), M.stand, 'toolcart', V(0, -3.15, z), stand); for (const x of [-L / 2 - .3, L / 2 + .3]) { mesh(cylZ(.18, .12), M.rubber, null, V(x, -3.32, z), stand); mesh(box(.18, 2.7, .18, .03), M.stand, null, V(x * .92, -1.8, z), stand); } mesh(box(L + .4, .14, .16, .03), M.stand, null, V(0, -.48, z), stand); }
  for (const x of [-L / 2 + .1, L / 2 - .1]) mesh(box(.16, .12, 3.1, .03), M.stand, null, V(x, -.5, 0), stand);

  anchor('head-flatness', heads[0], V(0, DECK, .92));
  mv.push({ g: layer.acc, id: 'acc', v: V(-2.7, 0, 0) }, { g: layer.timingBelt, id: 'timing', v: V(-.95, 0, 0) }, { g: layer.timingCover, id: 'timingcover', v: V(-1.75, 0, 0) });

  /* ---------- aggiornamento ---------- */
  const st = { cover: true, head: true, section: false, bench: false }, off = new Set(), amt = {};
  const parts = [
    ['acc', 'Cinghia servizi, alternatore e pompa acqua', [], 'Prima di togliere la cinghia segna il senso di rotazione.'],
    ['intake', 'Collettore di aspirazione', [], 'Chiudi i condotti con nastro: nulla deve cadere nei cilindri.'],
    ['exhaust', 'Collettore di scarico', [], 'Solo a motore freddo. La guarnizione va sostituita al rimontaggio.'],
    ['cover', 'Copritestata', isV ? ['intake'] : [], 'Scollega le bobine o gli iniettori, poi svita in ordine incrociato.'],
    ['plugs', diesel ? 'Iniettori' : 'Candele', ['cover'], diesel ? 'Tieni gli iniettori in ordine di cilindro: hanno una taratura propria.' : 'Osserva il colore degli elettrodi: racconta come brucia ogni cilindro.'],
    ['timingcover', 'Carter della distribuzione', ['acc', 'cover'], 'Per sfilarlo bisogna prima togliere la puleggia dell\'albero motore.'],
    ['timing', 'Cinghia di distribuzione e pulegge', ['timingcover'], 'Porta il cilindro 1 al punto morto superiore e blocca gli alberi con gli attrezzi di fase.'],
    ['cams', 'Alberi a camme', ['timing'], 'Allenta i supporti poco alla volta, per non piegare gli alberi.'],
    ['head', 'Testata', ['intake', 'exhaust', 'cams'], 'Allenta le viti dall\'esterno verso il centro, in più passaggi. Le viti a snervamento non si riutilizzano.'],
    ['valves', 'Valvole e molle', ['head'], 'Serve il premimolle. Ogni valvola torna nella sua sede.'],
    ['filter', 'Filtro olio', [], 'Scarica prima l\'olio in un contenitore: è un rifiuto pericoloso.'],
    ['pan', 'Coppa olio', ['filter'], 'Controlla se sul fondo ci sono residui metallici.'],
    ['oilpump', 'Pompa olio', ['pan', 'timing'], 'Controlla con lo spessimetro il gioco tra ingranaggi e corpo.'],
    ['pistons', 'Pistoni e bielle', ['head', 'pan'], 'Numera bielle e cappelli: non vanno scambiati. I pistoni si sfilano dall\'alto.'],
    ['flywheel', 'Volano', [], 'Blocca il volano prima di svitare. Le viti vanno sostituite.'],
    ['crank', 'Albero motore', ['pistons', 'flywheel', 'oilpump'], 'Togli i cappelli di banco in ordine e misura i perni con il micrometro.']
  ].map(([id, name, deps, note]) => ({ id, name, deps, note }));
  const api = {
    group: root, pts, lay, length: L, throttle, thermo: th.clone().add(V(.05, .05, .47)), pump: V(ax + .4, wp[0] - .25, wp[1] - .3), st, parts, off, amt, mv,
    reach: () => off.has('crank') ? L * 2 + 5 : off.size > 1 ? L + 5 : L + 1.5, shift: () => off.has('crank') ? L * .55 : 0,
    setOff(id, v) { v ? off.add(id) : off.delete(id); st.cover = !off.has('cover'); st.head = !off.has('head'); api.set({}); },
    set(o) {
      Object.assign(st, o); const sec = st.section, H = id => sec && !off.has(id);
      fronts.forEach(g => g.visible = !sec); cuts.forEach(g => g.visible = sec);
      ig.visible = !H('intake'); mv.forEach(m => { if (m.id === 'exhaust') m.g.visible = !H('exhaust'); }); layer.acc.visible = !H('acc');
      layer.bay.visible = !st.bench; stand.visible = st.bench; layer.timingCover.visible = !H('timingcover') && (st.bench || st.cover);
      headSkins.forEach(m => { m.material = sec ? M.ghost : M.alu; m.castShadow = !sec; });
    },
    update(crankDeg, dt, phase, vib) {
      const th = crankDeg * D; crank.rotation.x = th;
      for (const s of spin) s.o.rotation.x = (crankDeg - (s.cam ? phase : 0)) * s.k * D;
      for (const { p, r, off } of pistons) {
        const a = (crankDeg - off) * D, y = THROW * Math.cos(a), z = THROW * Math.sin(a), pin = y + Math.sqrt(ROD * ROD - z * z);
        p.position.y = pin + .05; r.position.set(r.position.x, y, z); r.rotation.x = Math.atan2(-z, pin - y);
      }
      for (const v of valves) { let a = (((crankDeg - phase - v.off - v.c) % 720) + 1080) % 720 - 360; v.m.position.y = Math.abs(a) < 115 ? -.1 * Math.pow(Math.cos(a / 115 * Math.PI / 2), 2) : 0; }
      M.timingBelt.map.offset.x = -crankDeg * D * .23 * 9 % 1; M.accBelt.map.offset.x = -crankDeg * D * .42 * 9 % 1;
      const k = 1 - Math.exp(-dt * 5);
      for (const m of mv) { const a = amt[m.id] ?? 0; m.g.position.copy(m.v).multiplyScalar(a); if (m.id === 'cover') m.g.visible = st.bench || a < .9; }
      for (const m of parts) { const t = off.has(m.id) ? 1 : 0, a = amt[m.id] ?? 0; amt[m.id] = Math.abs(t - a) < .002 ? t : a + (t - a) * k; }
      root.position.set(Math.sin(crankDeg * .13) * vib * .0015, Math.sin(crankDeg * .21) * vib * .0025, Math.cos(crankDeg * .17) * vib * .002);
    },
    dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); root.removeFromParent(); }
  };
  api.set({}); return api;
}
