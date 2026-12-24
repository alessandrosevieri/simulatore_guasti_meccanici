// Freni, sospensioni e scarico, costruiti da codice.
// Angolo ruota: origine al centro ruota, X verso l'esterno, Y alto, Z avanti. Scarico: coordinate dell'auto.
import * as THREE from 'three';
import { M, canvasTex } from './materials.js';
import { mesh, box, cyl, cylX, cylZ, tube, clamp, bolt } from './engine3d.js';
import { wheel } from './car3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D = Math.PI / 180, TAU = Math.PI * 2, GR = -3.5;
const ds = m => Object.assign(m.clone(), { side: THREE.DoubleSide });
const std = o => new THREE.MeshStandardMaterial(o);
const X = {                                   // materiali propri del modulo
  cast: std({ color: 0x6d6a66, metalness: .65, roughness: .6 }), pad: std({ color: 0x3a3531, roughness: .95 }), red: std({ color: 0xa52a20, metalness: .25, roughness: .4 }),
  spring: std({ color: 0x2c5f96, metalness: .3, roughness: .4 }), damper: std({ color: 0x22262a, metalness: .5, roughness: .35 }), arm: std({ color: 0x3b4045, metalness: .55, roughness: .5 }),
  steelEx: std({ color: 0x9a948b, metalness: .85, roughness: .42 }), hot: std({ color: 0x8d7563, metalness: .8, roughness: .45 }), foil: std({ color: 0xc9cccd, metalness: .9, roughness: .5, side: THREE.DoubleSide }), wool: std({ color: 0xd9c98e, roughness: 1 })
};
export const disc = (ro, ri, w, mat, info, at, parent, a0 = 0, a1 = TAU) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, a0, a1); if (a1 - a0 < TAU - .01) { s.absarc(0, 0, ri, a1, a0, true); s.closePath(); } else if (ri) s.holes.push(new THREE.Path().absarc(0, 0, ri, 0, TAU)); return mesh(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 56 }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), mat, info, at, parent); };
export const ring = (n, r, f, o = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + o; f(V(0, Math.cos(a) * r, Math.sin(a) * r), a, i); } };

/* struttura comune: pezzi smontabili, punti di misura, aggiornamento */
export function unit(parts, opt) {
  const root = new THREE.Group(), off = new Set(), amt = {}, mv = [], pts = {}, st = { section: false, bench: true };
  const u = {
    group: root, parts: parts.map(([id, name, deps, note]) => ({ id, name, deps, note })), off, amt, mv, pts, st, shift: () => 0, reach: () => off.size > 1 ? opt.far : opt.near, at: opt.at, dir: opt.dir, max: opt.max,
    part(id, x, y, z, parent = root) { const g = new THREE.Group(); parent.add(g); mv.push({ g, id, v: V(x, y, z) }); return g; },
    anchor(id, parent, p) { const o = new THREE.Object3D(); o.position.copy(p); parent.add(o); pts[id] = o; },
    setOff(id, v) { v ? off.add(id) : off.delete(id); }, set(o) { Object.assign(st, o); opt.section?.(st.section); u.stand && (u.stand.visible = st.bench); },
    update(sim, dt) { const k = 1 - Math.exp(-dt * 5); for (const p of u.parts) { const t = off.has(p.id) ? 1 : 0, a = amt[p.id] ?? 0; amt[p.id] = Math.abs(t - a) < .002 ? t : a + (t - a) * k; } for (const m of mv) m.g.position.copy(m.v).multiplyScalar(amt[m.id] ?? 0); u.tick?.(sim, dt); },
    dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); root.removeFromParent(); }
  }; return u;
}
export function stand(u, h) { const s = u.stand = new THREE.Group(); u.group.add(s); for (const z of [-1.3, 1.3]) mesh(box(.2, .18, .2, .03), M.stand, null, V(h.x, h.y, z), s); mesh(box(.3, .3, 3, .04), M.stand, null, V(h.x, h.y, 0), s); mesh(box(.3, h.y - GR, .3, .04), M.stand, null, V(h.x, (h.y + GR) / 2, 0), s); mesh(box(4.4, .16, .3, .04), M.stand, null, V(h.x + 1.2, GR + .1, 0), s); mesh(box(.3, .16, 4, .04), M.stand, null, V(h.x, GR + .1, 0), s); return s; }

/* ruota, mozzo, montante */
function bareWheel(p) { const g = new THREE.Group(); p.add(g); const r = wheel(1, 0, g, true); r.parent.position.set(0, 0, 0); return r; }
function hubAssy(p, rot) {
  disc(.72, .22, .12, M.machined, 'hub', V(.1, 0, 0), rot); mesh(cylX(.34, .3, 32), M.machined, 'hub', V(.26, 0, 0), rot); mesh(cylX(.2, .34, 6), M.steel, 'hub', V(.3, 0, 0), rot);
  ring(5, .5, q => mesh(cylX(.07, .55, 14), M.steel, 'hub', q.clone().setX(.4), rot)); disc(.6, .3, .5, M.steel, 'wbearing', V(-.22, 0, 0), p); ring(14, .45, q => mesh(new THREE.SphereGeometry(.075, 12, 8), M.machined, 'wbearing', q.setX(.05), p));
}
function knuckle(p) {
  disc(.82, .5, .42, X.cast, 'knuckle', V(-.24, 0, 0), p); const a = mesh(box(.36, 1.5, .55, .12), X.cast, 'knuckle', V(-.42, .85, 0), p); a.rotation.z = .16; mesh(box(.36, 1.0, .5, .12), X.cast, 'knuckle', V(-.36, -.85, 0), p); mesh(box(.3, .34, 1.4, .1), X.cast, 'knuckle', V(-.45, -.25, -.85), p); disc(.56, .4, .1, M.gear, 'absring', V(-.5, 0, 0), p);
}

/* ================= FRENI ================= */
export const BRAKES = { disc: 'A disco (anteriori)', drum: 'A tamburo (posteriori)' };
export function buildBrakes(kind) {
  const isD = kind === 'disc';
  const u = unit(isD ? [
    ['wheel', 'Ruota', [], 'Allenta i bulloni con la ruota a terra, poi solleva l\'auto. Al rimontaggio usa la chiave dinamometrica.'],
    ['caliper', 'Pinza freno', ['wheel'], 'Non lasciarla appesa al tubo: legala alla molla con un filo.'],
    ['pads', 'Pastiglie', ['caliper'], 'Vanno sostituite sempre su entrambe le ruote dello stesso asse.'],
    ['bracket', 'Supporto pinza', ['pads'], 'Pulisci le guide e metti il grasso specifico, mai grasso comune.'],
    ['disc', 'Disco', ['bracket'], 'Pulisci bene la superficie del mozzo: anche un po\' di ruggine fa vibrare il disco nuovo.'],
    ['shield', 'Riparo e sensore ABS', ['disc'], 'Stacca il sensore con delicatezza: il cavo si rompe facilmente.'],
    ['hub', 'Mozzo e cuscinetto', ['disc', 'shield'], 'Il cuscinetto si monta con la pressa.']
  ] : [
    ['wheel', 'Ruota', [], 'Metti i cunei alle ruote anteriori: togliendo il tamburo il freno a mano non lavora.'],
    ['drum', 'Tamburo', ['wheel'], 'Rilascia il freno a mano e allenta il registro, se il tamburo non si sfila.'],
    ['springs', 'Molle e registro', ['drum'], 'Fai una foto prima di smontare. Usa gli occhiali: le molle possono scattare.'],
    ['shoes', 'Ganasce', ['springs'], 'La polvere è nociva: usa il pulitore spray, mai l\'aria compressa.'],
    ['cylinder', 'Cilindretto idraulico', ['shoes'], 'Tappa subito il tubo: il liquido freni rovina la vernice.'],
    ['hub', 'Mozzo e cuscinetto', ['drum'], 'Il dado va serrato alla coppia prescritta.']
  ], { near: 6.4, far: 11, at: V(.6, 0, 0), dir: V(.95, .32, .5) });
  const R = new THREE.Group(), rotW = bareWheel(u.part('wheel', -.2, 0, -7.2)), H = u.part('hub', 1.2, 0, 0), HR = new THREE.Group(); H.add(HR); u.group.add(R); hubAssy(H, HR); knuckle(R); stand(u, V(-1.1, -.1, 0)); mesh(box(1, .5, .6, .06), M.stand, null, V(-.85, -.1, 0), u.stand);
  let mats;
  if (isD) {
    const dg = u.part('disc', 3.0, 0, 0), DR = new THREE.Group(); dg.add(DR); mats = M.machined.clone(); for (const x of [-.12, .12]) disc(1.55, .82, .09, mats, 'brakedisc', V(x, 0, 0), DR); ring(40, 1.18, (q, a) => { const v = mesh(box(.15, .66, .035, .01), X.cast, 'brakedisc', q, DR); v.rotation.x = a; }); mesh(new THREE.CylinderGeometry(.84, .84, .26, 48, 1, true).rotateZ(Math.PI / 2), ds(X.cast), 'brakedisc', V(.08, 0, 0), DR); disc(.84, .36, .07, X.cast, 'brakedisc', V(.22, 0, 0), DR); ring(5, .5, q => mesh(cylX(.095, .09, 14), M.dark, 'brakedisc', q.setX(.22), DR));
    const sh = u.part('shield', -.0, 0, 2.3); disc(1.62, .85, .03, M.pan, 'shield', V(-.3, 0, 0), sh, -40 * D, 215 * D); mesh(cylX(.07, .5, 14), M.plastic, 'abssensor', V(-.55, .55, .35), sh); tube([V(-.8, .55, .35), V(-1.2, .8, .4), V(-1.3, 1.6, .2), V(-1.9, 2.2, 0)], .035, M.loom, 'abssensor', sh);
    // gruppo pinza: l'alto locale è la direzione radiale, girato verso il retro della ruota
    const turn = p => { const g = new THREE.Group(); g.rotation.x = -100 * D; p.add(g); return g; }, br = turn(u.part('bracket', -.2, .3, -1.3)), cal = turn(u.part('caliper', .4, 1.2, -3.4)), p1 = turn(u.part('pads', 0, .7, -2.3)), P = [new THREE.Group(), new THREE.Group()]; p1.add(...P);
    for (const z of [-.72, .72]) { mesh(box(.62, .55, .2, .05), X.cast, 'bracket', V(-.06, 1.15, z), br); mesh(cylX(.07, .85, 16), M.steel, 'guide', V(-.3, 1.5, z), br); mesh(cylX(.1, .2, 14), M.rubber, 'guide', V(-.12, 1.5, z), br); } mesh(box(.14, .3, 1.6, .05), X.cast, 'bracket', V(-.42, .98, 0), br);
    mesh(box(.44, .92, 1.0, .13), X.red, 'caliper', V(-.55, 1.2, 0), cal); mesh(box(1.12, .22, .92, .09), X.red, 'caliper', V(-.08, 1.72, 0), cal); mesh(box(.2, .85, .92, .08), X.red, 'caliper', V(.42, 1.32, 0), cal); mesh(cylX(.4, .4, 32), X.red, 'caliper', V(-.78, 1.18, 0), cal); const pis = mesh(cylX(.31, .3, 32), M.machined, 'piston-b', V(-.36, 1.18, 0), cal); mesh(cyl(.05, .22, 8), M.brass, 'bleed', V(-.7, 1.78, .3), cal); for (const z of [-.72, .72]) mesh(box(.14, .2, .3, .05), X.red, 'caliper', V(-.66, 1.5, z), cal);
    P.forEach((g, i) => { const s = i ? 1 : -1; mesh(box(.07, .62, 1.16, .04), M.steel, 'pads', V(s * .305, 1.2, 0), g); mesh(box(.1, .54, 1.04, .03), X.pad, 'pads', V(s * .225, 1.2, 0), g); });
    tube([V(-.9, -.4, -1.25), V(-1.5, .2, -1.3), V(-1.7, 1.3, -.9), V(-2.0, 2.2, -.4)], .06, M.rubber, 'bhose', R); u.anchor('hose', R, V(-1.55, .6, -1.2));
    u.anchor('pad', p1, V(.2, 1.5, .4)); u.anchor('disc', dg, V(.16, 1.2, .8)); u.anchor('runout', dg, V(.16, 1.4, -.2)); u.anchor('slide', br, V(-.3, 1.55, .72)); u.anchor('abs', sh, V(-.7, .55, .35));
    u.tick = (s, dt) => { const w = (s.kmh || 0) / 3.6 / .31 * dt / 3; HR.rotation.x += w; DR.rotation.x += w; rotW.rotation.x += w; const q = Math.min(1, (s.press || 0) / 40), g = (1 - q) * .02; P[0].position.x = -g; P[1].position.x = g; pis.position.x = -.36 + q * .02 - g; dg.rotation.y = s.s?.runout ? Math.sin(DR.rotation.x) * .012 : 0; const h = Math.max(0, Math.min(1, ((s.Td || 20) - 330) / 350)); mats.emissive.setRGB(h, h * .16, 0); };
  } else {
    const dg = u.part('drum', 1.2, 0, -4), DR = new THREE.Group(); dg.add(DR); const dm = ds(X.cast); mesh(new THREE.LatheGeometry([[.36, .52], [1.38, .52], [1.5, .42], [1.5, -.42], [1.36, -.42], [1.34, .36], [.36, .42]].map(q => new THREE.Vector2(...q)), 64).rotateZ(-Math.PI / 2), dm, 'drum', null, DR); for (const x of [-.3, 0, .3]) disc(1.56, 1.45, .06, X.cast, 'drum', V(x, 0, 0), DR); ring(5, .5, q => mesh(cylX(.095, .04, 14), M.dark, 'drum', q.setX(.53), DR));
    disc(1.46, .5, .05, M.pan, 'backplate', V(-.45, 0, 0), R); const sp = u.part('springs', 4.4, 0, 0), sg = u.part('shoes', 1.9, 0, 0), cy = u.part('cylinder', 2.2, 1.7, 0), S2 = [new THREE.Group(), new THREE.Group()]; sg.add(...S2);
    S2.forEach((g, i) => { const c = i ? 0 : Math.PI, a = c - 62 * D, b = c + 62 * D; disc(1.24, 1.14, .52, M.steel, 'shoes', V(-.08, 0, 0), g, a, b); disc(1.32, 1.245, .5, X.pad, 'shoes', V(-.08, 0, 0), g, a + .06, b - .06); disc(1.16, .82, .06, M.steel, 'shoes', V(-.08, 0, 0), g, a - .05, b + .05); });
    mesh(cylZ(.2, .72, 28), X.cast, 'wcyl', V(-.08, 1.02, 0), cy); const cp = [-1, 1].map(s => mesh(cylZ(.13, .2, 20), M.machined, 'wcyl', V(-.08, 1.02, s * .42), cy)); mesh(cylX(.05, .4, 10), M.brass, 'bleed', V(-.5, 1.1, 0), cy);
    const coil = (a, b, r, n, p, info) => { const L = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), L.clone().normalize()), k = []; for (let i = 0; i <= n * 10; i++) { const t = i / (n * 10); k.push(V(Math.cos(t * n * TAU) * r, Math.sin(t * n * TAU) * r, t * L.length()).applyQuaternion(q).add(a)); } return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(k), n * 10, .02, 6), M.steel, info, null, p); };
    coil(V(.02, .72, -.6), V(.02, .72, .6), .07, 16, sp, 'springs'); coil(V(.02, -.95, -.5), V(.02, -.95, .5), .07, 14, sp, 'springs'); mesh(cylZ(.05, 1.3, 14), M.brass, 'adjuster', V(-.04, .5, 0), sp); mesh(cylZ(.12, .08, 18), M.gear, 'adjuster', V(-.04, .5, .35), sp); mesh(box(.05, 1.5, .16, .02), M.forged, 'handlever', V(.02, 0, .82), sp).rotation.x = -.12; for (const z of [-1, 1]) coil(V(-.3, -.1, z * .98), V(.12, -.1, z * .98), .09, 5, sp, 'springs'); mesh(box(.3, .3, .5, .05), X.cast, 'backplate', V(-.2, -1.1, 0), R);
    tube([V(-.5, -.75, .8), V(-1.0, -.9, 1.0), V(-1.8, -.8, 1.3), V(-2.6, -.8, 1.2)], .05, M.loom, 'cable', R); tube([V(-.5, 1.02, 0), V(-1.0, 1.2, 0), V(-1.5, .9, -.3), V(-2.4, .8, -.5)], .045, M.steel, 'bhose', R);
    u.anchor('shoe', sg, V(.1, .3, 1.28)); u.anchor('drum', dg, V(.55, 1.1, .4)); u.anchor('cyl', cy, V(.12, 1.05, 0)); u.anchor('adj', sp, V(.05, .5, .1));
    u.tick = (s, dt) => { const w = (s.kmh || 0) / 3.6 / .31 * dt / 3; for (const o of [HR, DR, rotW]) o.rotation.x += w; const q = Math.max(Math.min(1, (s.press || 0) / 40), s.hand ? 1 : 0) * .02; S2[0].position.z = -q; S2[1].position.z = q; cp[0].position.z = -.42 - q; cp[1].position.z = .42 + q; };
  }
  return u;
}

/* ================= SOSPENSIONI ================= */
export const SUSP = { mcp: 'Anteriore McPherson', dw: 'Anteriore a quadrilateri', rear: 'Posteriore a ponte torcente' };
export function buildSuspension(kind, inCar) {
  if (kind === 'rear') return buildRear();
  const mc = kind === 'mcp', u = unit([
    ['wheel', 'Ruota', [], 'Prima di smontare controlla il consumo del battistrada: racconta l\'assetto.'],
    ['link', 'Bieletta della barra stabilizzatrice', ['wheel'], 'Tieni fermo il perno con la brugola mentre sviti il dado.'],
    ['tie', 'Tirante dello sterzo', ['wheel'], 'Segna la posizione del registro. Dopo il rimontaggio serve la convergenza.'],
    ...(mc ? [] : [['upper', 'Braccio superiore', ['wheel'], 'Serra le boccole con l\'auto a terra, in posizione di marcia.']]),
    ['strut', 'Gruppo molla e ammortizzatore', ['link', ...(mc ? [] : ['upper'])], 'Non allentare mai il dado centrale con la molla carica.'],
    ['top', 'Supporto superiore', ['strut'], 'Prima va compressa la molla con l\'attrezzo premimolla: è un\'operazione pericolosa.'],
    ['spring', 'Molla', ['top'], 'Le molle si sostituiscono in coppia sullo stesso asse.'],
    ['shaft', 'Semiasse', ['tie', 'strut'], 'Non tirarlo dal giunto: si sfila dal cambio.'],
    ['hub', 'Mozzo, disco e montante', ['shaft'], 'Controlla il gioco del cuscinetto prima di smontare.'],
    ['arm', 'Braccio inferiore e testina', ['hub'], 'La testina si stacca con l\'estrattore, senza martellare il soffietto.']
  ], { near: 11, far: 17, at: V(-1.6, 1.4, 0), dir: V(.75, .28, .8) });
  const wheelP = u.part('wheel', .6, 0, -7.6), rotW = inCar ? null : bareWheel(wheelP), hubP = u.part('hub', 2.6, 0, 0), HR = new THREE.Group(), K = new THREE.Group(); hubP.add(K); K.add(HR);
  if (!inCar) { hubAssy(K, HR); for (const x of [-.12, .12]) disc(1.55, .82, .09, M.machined, 'brakedisc', V(x, 0, 0), HR); disc(.84, .36, .3, X.cast, 'brakedisc', V(.08, 0, 0), HR); } knuckle(K);
  /* biella generica fra due punti: si orienta a ogni aggiornamento */
  const links = [], link = (id, v, a, b, draw) => { const p = u.part(id, ...v), g = new THREE.Group(); p.add(g); const L = a.distanceTo(b); draw(g, L); links.push({ g, a, b }); return g; }, ball = (g, y, info) => { mesh(new THREE.SphereGeometry(.17, 20, 14), M.machined, info, V(0, y, 0), g); mesh(cyl(.2, .2, 20, .12), M.rubber, info, V(0, y + .12, 0), g); };
  const K0 = { ball: V(-.42, -1.25, 0), tie: V(-.5, -.25, -1.45), top: V(-.62, 1.75, 0) };
  /* braccio inferiore: triangolo, perno verso telaio in x = -4.6 */
  const pivot = V(-4.6, -1.1, 0), armP = u.part('arm', 0, -1.7, 0), AG = new THREE.Group(); AG.position.copy(pivot); armP.add(AG); { const s = new THREE.Shape(); s.moveTo(0, -1.25); s.quadraticCurveTo(2.0, -.5, 4.1, -.16); s.lineTo(4.1, .16); s.quadraticCurveTo(2.0, .5, .1, 1.35); s.lineTo(-.18, 1.2); s.quadraticCurveTo(1.0, 0, -.18, -1.1); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .04, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, .08, 0), X.arm, 'arm', null, AG); for (const z of [-1.2, 1.3]) { mesh(cylZ(.26, .46, 28), M.steel, 'bush', V(-.05, 0, z), AG); mesh(cylZ(.21, .5, 24), M.rubber, 'bush', V(-.05, 0, z), AG); mesh(cylZ(.09, .62, 18), M.machined, 'bush', V(-.05, 0, z), AG); } mesh(cyl(.24, .26, 24), M.steel, 'balljoint', V(4.18, 0, 0), AG); mesh(cyl(.14, .22, 20, .22), M.rubber, 'balljoint', V(4.18, .22, 0), AG); mesh(cyl(.07, .6, 14), M.machined, 'balljoint', V(4.18, .4, 0), AG); }
  link('tie', [0, 0, -2.8], V(-4.9, -.15, -1.6), K0.tie, (g, L) => { mesh(cyl(.07, L - .4), M.steel, 'tierod', V(0, L / 2, 0), g); mesh(cyl(.13, .6, 6), M.gear, 'tierod', V(0, L - .7, 0), g); ball(g, L, 'tierod'); for (let i = 0; i < 7; i++) mesh(new THREE.TorusGeometry(.2 + (i % 2) * .05, .05, 8, 24).rotateX(Math.PI / 2), M.rubber, 'tierod', V(0, .1 + i * .12, 0), g); });
  link('shaft', [0, -.4, 3.2], V(-5.2, .15, 0), V(-.35, 0, 0), (g, L) => { mesh(cyl(.14, L), M.forged, 'shaft', V(0, L / 2, 0), g); for (const [y, s] of [[.5, -1], [L - .6, 1]]) { for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(.2 + i * .045, .045, 8, 28).rotateX(Math.PI / 2), M.rubber, 'cvboot', V(0, y + s * (i * .1 - .2), 0), g); mesh(cyl(.44, .36, 32), M.forged, 'cvjoint', V(0, y + s * .55, 0), g); } });
  /* barra stabilizzatrice e bieletta */
  const barY = -.55, bar = tube([V(-6.4, barY, 2.1), V(-3.2, barY, 2.1), V(-2.3, barY, 2.0), V(-1.5, barY, 1.1)], .11, X.arm, 'swaybar', u.group); mesh(box(.4, .4, .4, .08), M.rubber, 'swaybar', V(-4.2, barY, 2.1), u.group);
  link('link', [.4, 0, 2.6], V(-1.5, barY, 1.1), V(-1.15, 1.35, .75), (g, L) => { mesh(cyl(.06, L), M.steel, 'swaylink', V(0, L / 2, 0), g); ball(g, 0, 'swaylink'); ball(g, L, 'swaylink'); });
  /* gruppo molla-ammortizzatore */
  const T0 = mc ? V(-2.15, 4.5, -.15) : V(-2.7, 3.6, 0), B0 = mc ? V(-.62, .9, 0) : V(-2.25, -.95, 0), sg = new THREE.Group(), dir = T0.clone().sub(B0).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), sP = u.part('strut', 0, 1.2, 0); sP.add(sg);
  const dm = new THREE.Group(), rodG = new THREE.Group(), spP = u.part('spring', 0, 1.6, 0, rodG), topP = u.part('top', 0, 2.9, 0, rodG); sg.add(dm, rodG);
  const seat = mc ? 1.15 : 2.0; mesh(cyl(mc ? .3 : .22, mc ? 2.1 : 1.5, 32), X.damper, 'damper', V(0, mc ? 1.0 : 2.25, 0), dm); mesh(cyl(.64, .07, 40), M.pan, 'damper', V(0, seat, 0), dm); if (mc) mesh(box(.5, .9, .5, .08), M.steel, 'damper', V(.14, .2, 0), dm); else { mesh(box(.42, .34, 1.02, .1), X.cast, 'fork', V(0, 1.55, 0), dm); for (const z of [-.42, .42]) { mesh(box(.3, 1.6, .16, .06), X.cast, 'fork', V(0, .75, z), dm); mesh(cylZ(.2, .2, 24), X.cast, 'fork', V(0, -.02, z), dm); } mesh(cylZ(.1, 1.15, 16), M.steel, 'fork', V(0, -.02, 0), dm); }
  mesh(cyl(.085, mc ? 2.4 : 2.0, 20), M.machined, 'damper', V(0, mc ? -1.2 : -1.0, 0), rodG); mesh(cyl(.17, .55, 20), M.yellow, 'bumpstop', V(0, -.45, 0), topP); mesh(cyl(.66, .08, 40), M.steel, 'topmount', V(0, -.12, 0), topP); mesh(cyl(.5, .22, 36, .62), M.rubber, 'topmount', V(0, .04, 0), topP); ring(3, .48, p => mesh(cyl(.045, .4, 10), M.steel, 'topmount', V(p.y, .25, p.z), topP)); mesh(cyl(.14, .2, 6), M.steel, 'topmount', V(0, .22, 0), topP);
  const coilG = (() => { const k = [], n = 5.5; for (let i = 0; i <= 160; i++) { const t = i / 160; k.push(V(Math.cos(t * n * TAU) * .56, t, Math.sin(t * n * TAU) * .56)); } return new THREE.CatmullRomCurve3(k); })(); let spM = null, spL = 0; const setSpring = L => { if (Math.abs(L - spL) < .012) return; spL = L; const c = new THREE.CatmullRomCurve3(coilG.points.map(p => V(p.x, -p.y * L, p.z))); const g = new THREE.TubeGeometry(c, 160, .085, 9); if (spM) { spM.geometry.dispose(); spM.geometry = g; } else spM = mesh(g, X.spring, 'spring', V(0, -.17, 0), spP); };
  /* quadrilatero: braccio superiore */
  let UG; if (!mc) { const p = u.part('upper', 0, 1.0, -2.6); UG = new THREE.Group(); UG.position.set(-3.6, 1.65, 0); p.add(UG); for (const z of [-1, 1]) tube([V(-.05, 0, z * 1.55), V(.7, .06, z * 1.4), V(1.75, .06, z * .95), V(2.6, .03, z * .3), V(2.98, 0, 0)], .13, X.arm, 'upperarm', UG); for (const z of [-1.55, 1.55]) { mesh(cylZ(.2, .36, 24), M.steel, 'bush', V(-.05, 0, z), UG); mesh(cylZ(.16, .4, 20), M.rubber, 'bush', V(-.05, 0, z), UG); } mesh(cyl(.24, .3, 22), M.steel, 'balljoint', V(2.98, 0, 0), UG); }
  if (!inCar) { const s = stand(u, V(-5.6, -.6, 0)); mesh(box(.5, .5, 4.6, .08), M.stand, null, V(-5.3, -1.05, 0), s); mesh(box(.35, 6.4, .35, .04), M.stand, null, V(-5.3, 2.2, -1.9), s); mesh(box(4.2, .3, .35, .04), M.stand, null, V(-3.4, 5.2, -1.9), s); mesh(box(1.7, .16, 2.4, .04), M.stand, null, V(T0.x, T0.y + .3, -.8), s); if (!mc) for (const z of [-1.55, 1.55]) mesh(box(1.7, .22, .22, .04), M.stand, null, V(-4.45, 1.65, z), s); mesh(box(.3, 5.2 - T0.y, .3, .04), M.stand, null, V(T0.x, (T0.y + 5.2) / 2 + .1, -1.8), s); }
  u.anchor('ball', AG, V(4.2, .3, .2)); u.anchor('bush', AG, V(0, .2, 1.3)); u.anchor('wbear', K, V(.45, .2, .2)); u.anchor('tie', K, V(-.5, -.1, -1.4)); u.anchor('damper', dm, V(.25, 1.7, .25)); u.anchor('springv', spP, V(.4, -1, .45)); u.anchor('linkv', u.group, V(-1.4, .4, 1.1)); u.anchor('boot', u.group, V(-1.7, .3, .3));
  const up = V(0, 1, 0), tmp = V(0, 0, 0);
  u.tick = (s, dt) => {
    const y = THREE.MathUtils.clamp(s.wheelY || 0, -.75, .9), w = (s.kmh || 0) / 3.6 / .31 * dt / 3; HR.rotation.x += w; if (rotW) rotW.rotation.x += w; K.position.y = y; wheelP.position.y += y;
    AG.rotation.z = Math.asin(THREE.MathUtils.clamp((K0.ball.y + y - pivot.y) / 4.2, -.5, .5)); if (UG) UG.rotation.z = Math.asin(THREE.MathUtils.clamp((1.72 + y - 1.65) / 3, -.5, .5));
    const ends = [K0.tie, V(-.35, 0, 0), V(-1.15, 1.35, .75)]; links.forEach((l, i) => { const b = tmp.copy(ends[i]); b.y += i === 2 ? y * .95 : y; l.g.position.copy(l.a); if (i === 2) l.g.position.y += y * .6; l.g.quaternion.setFromUnitVectors(up, b.sub(l.g.position).normalize()); });
    const b = B0.clone(); b.y += mc ? y : y * .55; dm.position.copy(b); const d = T0.clone().sub(b), L = d.length(), qq = new THREE.Quaternion().setFromUnitVectors(up, d.normalize()); dm.quaternion.copy(qq); rodG.position.copy(T0); rodG.quaternion.copy(qq); setSpring(Math.max(.8, L - seat - .2 + (u.amt.spring || 0) * .5));
  };
  u.tick({}, 0); if (inCar) { u.setSimple = y => u.tick({ wheelY: y }, 0); } return u;
}

/* retrotreno a ponte torcente: bracci longitudinali uniti da una traversa che si torce */
function buildRear() {
  const u = unit([
    ['wheel', 'Ruota', [], 'Metti i cunei alle ruote anteriori.'],
    ['damper', 'Ammortizzatore', ['wheel'], 'Sostieni il ponte con il cric prima di togliere l\'ultimo bullone.'],
    ['spring', 'Molla e tamponi', ['damper'], 'Abbassa il ponte piano: la molla esce da sola quando è scarica.'],
    ['drum', 'Tamburo freno', ['wheel'], 'Rilascia il freno a mano prima di sfilarlo.'],
    ['hub', 'Mozzo e cuscinetto', ['drum'], 'Dado nuovo e coppia prescritta.'],
    ['beam', 'Ponte e boccole', ['spring', 'hub'], 'Stacca prima tubi freno e cavi del freno a mano.']
  ], { near: 10.5, far: 14, at: V(-2, .7, 1), dir: V(.8, .35, -.75) });
  const PV = V(-1.7, -.2, 4.4), A = u.part('beam', 0, -1.9, 0), arm = p => { const g = new THREE.Group(); g.position.copy(PV); p.add(g); const h = new THREE.Group(); h.position.copy(PV).negate(); g.add(h); return [g, h]; }, [ag, a] = arm(A), piv = [ag], sub = id => (...v) => { const [g, h] = arm(u.part(id, ...v)); piv.push(g); return h; };
  tube([V(-1.7, -.2, 4.4), V(-1.6, -.35, 3.2), V(-1.45, -.35, 1.6), V(-1.0, -.1, .3), V(-.75, 0, 0)], .3, X.arm, 'rbeam', a); mesh(box(6.6, .7, .22, .08), X.arm, 'rbeam', V(-4.8, -.2, 2.55), a); mesh(box(6.6, .2, .75, .08), X.arm, 'rbeam', V(-4.8, .12, 2.75), a);
  mesh(cylX(.46, .7, 32), M.steel, 'rbush', V(-1.7, -.2, 4.4), a); mesh(cylX(.38, .74, 28), M.rubber, 'rbush', V(-1.7, -.2, 4.4), a); mesh(cylX(.13, 1.0, 18), M.machined, 'rbush', V(-1.7, -.2, 4.4), a); disc(.62, .2, .14, X.arm, 'rbeam', V(-.62, 0, 0), a); mesh(cyl(.78, .12, 36), X.arm, 'rbeam', V(-2.5, -.42, .9), a); mesh(box(1.2, .2, .7, .06), X.arm, 'rbeam', V(-2.1, -.5, .9), a); mesh(box(.5, .4, .5, .08), X.arm, 'rbeam', V(-1.25, -.35, -.75), a); mesh(box(.3, .3, 1.0, .06), X.arm, 'rbeam', V(-1.15, -.25, -.3), a);
  const H = sub('hub')(1.1, 0, 0), HR = new THREE.Group(); H.add(HR); disc(.72, .22, .12, M.machined, 'hub', V(.1, 0, 0), HR); mesh(cylX(.34, .3, 32), M.machined, 'hub', V(.26, 0, 0), HR); ring(5, .5, q => mesh(cylX(.07, .55, 14), M.steel, 'hub', q.setX(.4), HR)); disc(.6, .3, .5, M.steel, 'wbearing', V(-.22, 0, 0), H); disc(1.46, .5, .05, M.pan, 'backplate', V(-.45, 0, 0), H);
  const DP = sub('drum')(2.4, 0, 0), DR = new THREE.Group(); DP.add(DR); mesh(new THREE.LatheGeometry([[.36, .52], [1.38, .52], [1.5, .42], [1.5, -.42], [1.36, -.42], [1.34, .36], [.36, .42]].map(q => new THREE.Vector2(...q)), 64).rotateZ(-Math.PI / 2), ds(X.cast), 'drum', null, DR);
  const WP = sub('wheel')(1.5, 0, 6.6), rotW = bareWheel(WP);
  const T = V(-2.5, 3.0, .95), sp = u.part('spring', -.4, 1.2, 3.0), dp = u.part('damper', .6, .5, -2.4), dg = new THREE.Group(), rg = new THREE.Group(), DT = V(-1.55, 3.9, -1.5), DB = V(-1.25, -.35, -.75); dp.add(dg, rg); mesh(cyl(.27, 2.2, 30), X.damper, 'damper', V(0, 1.25, 0), dg); mesh(cylX(.2, .5, 24), M.rubber, 'damper', null, dg); mesh(cyl(.085, 2.4, 18), M.machined, 'damper', V(0, -1.2, 0), rg); mesh(cyl(.34, .3, 28), M.rubber, 'topmount', V(0, 0, 0), rg); mesh(cyl(.16, .5, 6), M.steel, 'topmount', V(0, .2, 0), rg);
  mesh(cyl(.7, .14, 36), M.rubber, 'bumpstop', V(T.x, T.y - .05, T.z), sp); mesh(cyl(.22, .7, 24), M.yellow, 'bumpstop', V(T.x, T.y - .4, T.z), sp); const k = []; for (let i = 0; i <= 150; i++) k.push(V(Math.cos(i / 150 * 5 * TAU) * .6, -i / 150, Math.sin(i / 150 * 5 * TAU) * .6)); let sm = null, sl = 0;
  const s = stand(u, V(-1.7, -1.0, 4.4)); mesh(box(.5, 1.0, .5, .06), M.stand, null, V(-2.3, -.45, 4.4), s); mesh(box(.3, 7.4, .3, .04), M.stand, null, V(-4.6, .3, .2), s); mesh(box(3.4, .24, .3, .04), M.stand, null, V(-3.0, 4.1, .2), s); mesh(box(1.8, .16, 2.9, .04), M.stand, null, V(-2.1, 4.02, -.3), s); mesh(cyl(.2, .9, 16), M.stand, null, V(T.x, 3.5, T.z), s); mesh(box(3.4, .2, .3, .04), M.stand, null, V(-3.2, GR + .1, 2.2), s);
  u.anchor('wbear', H, V(.45, .2, .2)); u.anchor('bush', a, V(-1.3, -.1, 4.5)); u.anchor('damper', dg, V(.25, 1.6, -.2)); u.anchor('springv', sp, V(-2.0, 1.4, .6));
  u.tick = (m, dt) => { const y = THREE.MathUtils.clamp(m.wheelY || 0, -.75, .9), t = Math.asin(y / 4.4), w = (m.kmh || 0) / 3.6 / .31 * dt / 3; piv.forEach(p => p.rotation.x = t); HR.rotation.x += w; DR.rotation.x += w; rotW.rotation.x += w; const f = p => p.clone().sub(PV).applyAxisAngle(V(1, 0, 0), t).add(PV), b = f(DB), d = DT.clone().sub(b), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()); dg.position.copy(b); dg.quaternion.copy(q); rg.position.copy(DT); rg.quaternion.copy(q);
    const L = T.y - .1 - f(V(-2.5, -.36, .9)).y; if (Math.abs(L - sl) > .012) { sl = L; const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(k.map(p => V(p.x, p.y * L, p.z))), 150, .095, 9); if (sm) { sm.geometry.dispose(); sm.geometry = g; } else sm = mesh(g, X.spring, 'spring', V(T.x, T.y - .1, T.z), sp); } };
  u.tick({}, 0); return u;
}

/* ================= SCARICO ================= */
export function buildExhaust(diesel, inCar) {
  const shells = [], inner = new THREE.Group();
  const u = unit([
    ['shield', 'Paracalore', [], 'Protegge pianale e tubi dal calore. Le viti arrugginite si spezzano: usa lo sbloccante.'],
    ['sens', diesel ? 'Sensori di temperatura e pressione' : 'Sonde lambda', [], 'Usa la chiave a tubo con la fessura per il cavo. Non far cadere la sonda: è di ceramica.'],
    ['rear', 'Silenziatore posteriore', [], 'Lubrifica i gommini con acqua e sapone, non con olio.'],
    ['mid', 'Silenziatore centrale e tubo', ['rear'], 'Le fascette vanno sostituite sempre.'],
    ['flex', 'Tubo flessibile', ['mid'], 'Non piegarlo più di pochi gradi: la maglia interna si rompe.'],
    ['cat', diesel ? 'Catalizzatore e filtro antiparticolato' : 'Catalizzatore', ['shield', 'sens', 'flex'], 'Contiene metalli preziosi: va consegnato a chi lo ricicla.'],
    ['down', 'Tubo di discesa', ['cat'], 'La guarnizione verso il collettore è sempre nuova.']
  ], { near: 23.5, far: 24, max: 42, at: V(3.4, .4, 0), dir: V(-.12, .5, 1), section: s => { shells.forEach(m => { m.material = s ? M.ghost : m.userData.mat; m.castShadow = !s; }); } });
  const L = new THREE.Group(); u.group.add(L); const P = (id, x, y, z) => u.part(id, x, y, z, L), Y = -1.75;
  const honey = std({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = diesel ? '#8d8a86' : '#d9cdb0'; g.fillRect(0, 0, w, h); g.fillStyle = diesel ? '#2c2a28' : '#7d6d4c'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if (!diesel || (i + j) % 2) g.fillRect(i * 8 + 1, j * 8 + 1, 6, 6); }), roughness: .9 }); honey.map.repeat.set(2, 2); const brick = std({ color: diesel ? 0x8d8a86 : 0xd9cdb0, roughness: .9 });
  // contenitore ovale con coni; asse Z
  const can = (p, z0, z1, r, info, mat, x = 0, y = Y, fl = .72) => { const g = new THREE.Group(); g.position.set(x, y, (z0 + z1) / 2); g.scale.set(1, fl, 1); p.add(g); const l = Math.abs(z1 - z0) / 2, m = mesh(new THREE.LatheGeometry([[.24, -l - .45], [r * .96, -l], [r, -l + .06], [r, l - .06], [r * .96, l], [.24, l + .45]].map(q => new THREE.Vector2(...q)), 48).rotateX(Math.PI / 2), ds(mat), info, null, g); m.userData.mat = m.material; shells.push(m); for (const s of [-1, 1]) { const b = mesh(new THREE.TorusGeometry(r, .035, 8, 48), mat, info, V(0, 0, s * (l - .06)), g); } return g; };
  const pipe = (p, pts, r = .25, mat = X.steelEx, info = 'expipe') => tube(pts, r, mat, info, p), fl = (p, z, x = 0, y = Y) => { const s = new THREE.Shape(); s.absellipse(0, 0, .62, .34, 0, TAU); s.holes.push(new THREE.Path().absarc(0, 0, .24, 0, TAU)); mesh(new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false, curveSegments: 30 }), M.forged, 'expipe', V(x, y, z - .05), p); for (const k of [-.46, .46]) bolt(V(x + k, y, z + .1), V(0, 0, 1), .07, p); }, hang = (p, x, y, z) => { mesh(box(.5, .36, .26, .1), M.rubber, 'hanger', V(x, y + .45, z), p); mesh(cylZ(.045, .7, 10), M.steel, 'hanger', V(x, y + .34, z), p); mesh(cylZ(.045, .7, 10), M.steel, 'hanger', V(x, y + .58, z), p); tube([V(x, y + .34, z - .3), V(x * .97, y + .1, z - .35), V(x * .9, y, z - .35)], .045, M.steel, 'hanger', p); };
  const dn = P('down', 0, 1.2, 1.6); pipe(dn, [V(0, .85, -1.55), V(0, .1, -1.75), V(0, -1.0, -2.2), V(0, Y, -2.9), V(0, Y, -3.4)], .28, X.hot, 'downpipe'); const f0 = new THREE.Group(); f0.rotation.x = Math.PI / 2; f0.position.set(0, .85, -1.55); dn.add(f0); fl(f0, 0, 0, 0); fl(dn, -3.4);
  const cl = diesel ? 3.1 : 2.3, cz = -3.75, cP = P('cat', 0, 0, .0), cg = can(cP, cz - .35, cz - .35 - cl, .82, 'cat', X.hot); fl(cP, -3.5); if (diesel) { mesh(cylZ(.76, .9, 40), brick, 'cat', V(0, 0, cl / 2 - .55), cg); mesh(cylZ(.76, 1.7, 40), honey, 'dpf', V(0, 0, -cl / 2 + .95), cg); } else mesh(cylZ(.76, cl - .4, 40), brick, 'cat', null, cg); for (const q of diesel ? [[cl / 2 - .1], [cl / 2 - 1.12], [-cl / 2 + .08]] : [[cl / 2 - .19], [-cl / 2 + .19]]) { const f = mesh(new THREE.CircleGeometry(.755, 40), Object.assign(honey, { side: THREE.DoubleSide }), 'cat', V(0, 0, q[0]), cg); }
  const ce = cz - .35 - cl - .45; pipe(cP, [V(0, Y, ce + .05), V(0, Y, ce - .5)]); fl(cP, ce - .5);
  const sP = P('shield', -2.6, 1.6, 0), shd = new THREE.CylinderGeometry(1.25, 1.25, cl + .9, 30, 1, true, -Math.PI * .42 + Math.PI, Math.PI * .84).rotateX(Math.PI / 2); mesh(shd, X.foil, 'hshield', V(0, Y - .1, cz - .35 - cl / 2), sP).scale.y = .82; for (let i = 0; i < 5; i++) { const t = mesh(new THREE.TorusGeometry(1.26, .025, 6, 30, Math.PI * .8), X.foil, 'hshield', V(0, Y - .1, cz - .7 - i * cl / 5), sP); t.rotation.z = Math.PI * .1; t.scale.y = .82; }
  const se = P('sens', 0, 1.6, 0), probe = (at, d, info) => { const g = new THREE.Group(); g.position.copy(at); g.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); se.add(g); mesh(cyl(.09, .4, 16), M.steel, info, V(0, .1, 0), g); mesh(cyl(.13, .14, 6), M.brass, info, V(0, .22, 0), g); mesh(cyl(.09, .36, 16), M.steel, info, V(0, .5, 0), g); tube([V(0, .65, 0), V(.1, 1.1, 0), V(.5, 1.4, .3), V(.9, 1.5, .8)], .045, M.loom, info, g); };
  probe(V(.2, -.6, -1.98), V(1, .5, .1), diesel ? 'tsens' : 'lambda'); probe(V(.12, Y + .2, ce - .25), V(.7, 1, 0), diesel ? 'tsens' : 'lambda2'); if (diesel) { mesh(box(.5, .4, .7, .06), M.plastic, 'dpsens', V(-1.5, Y + 1.4, cz - 2), se); for (const z of [cz - 1.35, ce + .55]) tube([V(-.55, Y + .4, z), V(-1.1, Y + .9, (z + cz - 2) / 2), V(-1.4, Y + 1.2, cz - 2)], .05, M.rubber, 'dpsens', se); }
  const fz = ce - .55, fP = P('flex', 0, 0, -1.6); fl(fP, fz - .05); pipe(fP, [V(0, Y, fz), V(0, Y, fz - .5)]); tube([V(0, Y, fz - .45), V(0, Y, fz - 1.2), V(0, Y, fz - 1.95)], .36, M.steel, 'flex', fP, 2.6); for (const z of [fz - .45, fz - 1.95]) mesh(cylZ(.39, .2, 30), X.steelEx, 'flex', V(0, Y, z), fP); pipe(fP, [V(0, Y, fz - 1.9), V(0, Y, fz - 3)]);
  const mz = fz - 3, mP = P('mid', 0, 0, -3.4), muf = (g, l, r) => { for (const s of [-1, 0, 1]) { const b = mesh(cylZ(r * .95, .04, 40), M.steel, 'muffler', V(0, 0, s * l * .28), g); } for (const x of [-r * .42, r * .42]) { mesh(cylZ(.2, l * .9, 20), X.steelEx, 'muffler', V(x, 0, 0), g); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, h = mesh(new THREE.SphereGeometry(.028, 6, 5), M.dark, null, V(x + Math.cos(a) * .2, Math.sin(a) * .2, -l * .38 + i * l * .095), g); h.castShadow = false; } } mesh(cylZ(r * .9, l * .2, 36), X.wool, 'muffler', V(0, 0, l * .42), g); };
  mesh(cylZ(.33, .4, 26), M.steel, 'exclamp', V(0, Y, mz), mP); pipe(mP, [V(0, Y, mz + .1), V(0, Y, mz - 2.4)]); muf(can(mP, mz - 2.7, mz - 5.7, .95, 'muffler', X.steelEx), 3, .95); hang(mP, .0, Y, mz - 2.1);
  const m2 = mz - 6.1; pipe(mP, [V(0, Y, m2), V(.4, Y, m2 - 2), V(1.6, Y, m2 - 4.2), V(2.6, Y + .1, -23.4), V(2.9, Y + 1.0, -25.6), V(3.1, Y + 1.1, -26.8), V(3.4, Y + .4, -28.0)]); hang(mP, 1.3, Y, m2 - 3.7);
  const rP = P('rear', 1.6, .3, -4.4); mesh(cylZ(.33, .4, 26), M.steel, 'exclamp', V(3.4, Y + .38, -28.05), rP); pipe(rP, [V(3.4, Y + .4, -28), V(3.6, Y + .05, -28.6), V(3.8, Y, -29)]); muf(can(rP, -29.3, -31.2, 1.15, 'muffler', X.steelEx, 3.9, Y, .62), 1.9, 1.15); pipe(rP, [V(4.0, Y, -31.5), V(4.6, Y - .2, -31.9), V(5, -2.25, -32.5), V(5, -2.25, -33.2)], .27, M.steel, 'tailpipe'); hang(rP, 2.9, Y + .1, -29); hang(rP, 4.4, Y, -31.4);
  u.anchor('flex', fP, V(0, Y + .35, fz - 1.2)); u.anchor('muff', mP, V(0, Y + .7, mz - 4.2)); u.anchor('hang', mP, V(1.3, Y + .5, m2 - 3.7)); u.anchor('shield', sP, V(0, Y + 1.0, cz - 1.5)); u.anchor('back', se, V(.6, -.4, -1.95)); u.anchor('tpre', cP, V(0, Y + .3, -3.7)); u.anchor('tpost', cP, V(0, Y + .3, ce - .3)); u.anchor('gasket', dn, V(.4, .9, -1.5)); u.anchor('gas', rP, V(5, -2.25, -33.3));
  if (!inCar) { L.position.set(0, 2.2, 17); const s = u.stand = new THREE.Group(); u.group.add(s); for (const z of [12.6, 5.5, -3, -13.2]) { mesh(box(1.6, .14, .3, .04), M.stand, null, V(z === -13.2 ? 3.8 : z === -3 ? .4 : 0, -.55, z), s); mesh(box(.2, 2.9, .2, .03), M.stand, null, V(z === -13.2 ? 3.8 : z === -3 ? .4 : 0, -2.05, z), s); mesh(box(2, .14, .3, .04), M.stand, null, V(z === -13.2 ? 3.8 : z === -3 ? .4 : 0, GR + .08, z), s); } u.group.rotation.y = Math.PI / 2; }
  u.line = L; u.carMode = c => { L.position.set(0, c ? 0 : 2.2, c ? 0 : 17); u.group.rotation.y = c ? 0 : Math.PI / 2; };
  const gl = X.hot.color.clone(); u.tick = s => { cg.position.x = s.s?.loose === 'hang' ? Math.sin((s.t || 0) * 9) * .03 : 0; }; u.set({}); return u;
}

/* sottoscocca fissa dell'auto, visibile sul ponte */
export function buildUnderbody() {
  const g = new THREE.Group(), pan = std({ color: 0x596066, metalness: .3, roughness: .65 }); mesh(box(12.6, .2, 20, .05), pan, null, V(0, -1.0, -13), g); mesh(box(12, .2, 6, .05), pan, null, V(0, -.6, -29.6), g); for (const s of [-1, 1]) { mesh(box(.9, .5, 27, .08), pan, null, V(s * 4.2, -1.3, -15), g); mesh(box(1.0, .7, 18, .1), pan, null, V(s * 7.0, -1.7, -14), g); }
  mesh(box(7, .5, 1.1, .14), X.arm, 'subframe', V(0, -1.45, -2.9), g); mesh(box(7, .45, .8, .14), X.arm, 'subframe', V(0, -1.45, .6), g); for (const s of [-1, 1]) mesh(box(.9, .4, 4.2, .12), X.arm, 'subframe', V(s * 3.1, -1.45, -1.2), g); mesh(cylX(.16, 9.4, 20), M.forged, 'tierod', V(0, -.5, -3.0), g);
  mesh(box(5.0, 1.0, 5.4, .3), M.plastic, 'fueltank', V(-2.8, -1.5, -20.6), g); mesh(box(11, .5, .9, .16), X.arm, 'beam', V(0, -.6, -25.6), g);
  const all = g, rear = new THREE.Group(); g.add(rear); g.userData.rear = rear; for (const s of [-1, 1]) { mesh(box(.8, .5, 3.8, .16), X.arm, 'beam', V(s * 5.2, -.7, -25), g); mesh(cylX(.36, .5, 24), M.rubber, 'bush', V(s * 5.2, -.8, -23.2), g); const c = []; for (let i = 0; i <= 90; i++) c.push(V(s * 4.6 + Math.cos(i / 90 * 5 * TAU) * .55, -.4 + i / 90 * 2.4, -25.4 + Math.sin(i / 90 * 5 * TAU) * .55)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 90, .09, 8), X.spring, 'spring', null, g); mesh(cyl(.24, 3.2, 24), X.damper, 'damper', V(s * 5.4, .9, -27.4), g); }
  for (const s of [-1, 1]) { const f = buildSuspension('mcp', true); f.group.position.set(s * 7.55, -.35, -1.4); f.group.scale.x = s; g.add(f.group); g.userData[s > 0 ? 'susR' : 'susL'] = f; } return g;
}
