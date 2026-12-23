// Auto generica e officina, costruite da codice (nessun marchio o modello reale).
import * as THREE from 'three';
import { M, canvasTex } from './materials.js';
import { mesh, box, cyl, cylX, cylZ, tube, clamp, bolt } from './engine3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const GROUND = -3.5;
const ZF = 7.6, ZR = -32.6, AXF = -1.4, AXR = -26.6, SILL = -2.25, WHEEL_Y = GROUND + 3.15, HX = 6.55, HZ0 = -3.2, HZ1 = 6.1;

function grid(nu, nv, f, mat, info, parent, closed) {
  const p = [], id = [], w = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(closed && i === nu ? 0 : i / nu, j / nv, i, j); p.push(q.x, q.y, q.z); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j; id.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals();
  return mesh(g, mat, info, null, parent);
}

/* linea di cintura della carrozzeria */
const beltY = z => z > 2 ? lerp(4.55, 3.55, sm(2, 7.8, z)) : z > -6 ? lerp(5.35, 4.55, sm(-6, 2, z)) : lerp(6.25, 5.35, sm(-33, -6, z));
const hxAt = z => HX - 1.75 * Math.pow(Math.max(0, z - 1.5) / 4.6, 2);
const inset = v => v < .3 ? .5 * Math.pow(1 - v / .3, 2) : v < .72 ? .04 * Math.sin((v - .3) / .42 * Math.PI) : .95 * Math.pow((v - .72) / .28, 2.1);
const ring = (() => {
  const raw = [], e = 2 / 4.6, zc = (ZF + ZR) / 2, hz = (ZF - ZR) / 2;
  for (let i = 0; i < 6000; i++) { const a = i / 6000 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); const z = zc + hz * Math.sign(s) * Math.pow(Math.abs(s), e); raw.push([8.75 * Math.sign(c) * Math.pow(Math.abs(c), e) * (1 - .07 * sm(0, 8, z) - .05 * sm(-24, -33, z)), z]); }
  const N = 760, out = []; let L = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; L.push(L[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  let k = 0; for (let i = 0; i < N; i++) { const t = i / N * L[raw.length]; while (L[k + 1] < t) k++; const a = raw[k], b = raw[(k + 1) % raw.length], f = (t - L[k]) / (L[k + 1] - L[k] || 1); out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]); }
  return out.map((p, i) => { const a = out[(i - 1 + N) % N], b = out[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: p[0], z: p[1], nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l }; });
})();
const surf = (r, y, off = 0) => { const top = beltY(r.z), v = Math.min(1, Math.max(0, (y - SILL) / (top - SILL))), d = off - inset(v); return V(r.x + r.nx * d, y, r.z + r.nz * d); };
const bottom = r => { let b = SILL; if (Math.abs(r.x) > 6) for (const a of [AXF, AXR]) { const d = Math.abs(r.z - a); if (d < 3.6) b = Math.max(b, WHEEL_Y + Math.sqrt(3.6 * 3.6 - d * d)); } return b; };
function patch(sel, y0, y1, off, mat, info, parent, nv = 8) {
  const rs = ring.filter(sel); rs.sort((a, b) => a.x - b.x || a.z - b.z);
  return grid(rs.length - 1, nv, (u, v, i) => surf(rs[i], lerp(typeof y0 === 'function' ? y0(rs[i]) : y0, typeof y1 === 'function' ? y1(rs[i]) : y1, v), off), mat, info, parent);
}
const label = (w, h, fn) => new THREE.MeshStandardMaterial({ map: canvasTex(w, h, fn), roughness: .5 });
const sticker = (mat, w, h, pos, parent, rot) => { const m = mesh(new THREE.PlaneGeometry(w, h), mat, null, pos, parent); if (rot) m.rotation.set(...rot); m.castShadow = false; return m; };

export function buildCar() {
  const car = new THREE.Group(), bay = new THREE.Group(); car.add(bay);

  /* ---- fiancate, paraurti, parafanghi ---- */
  const N = ring.length;
  grid(N, 16, (u, v, i) => { const r = ring[i % N]; const b = bottom(r), y = lerp(b, beltY(r.z), v); return surf(r, y); }, M.paint, null, car, false);
  const inner = r => { const w = sm(-5.2, -3.4, r.z), hx = lerp(7.35, hxAt(Math.min(r.z, HZ1 + .5)), w); return V(Math.max(-hx, Math.min(hx, r.x)), beltY(r.z) + .16, r.z > -5 ? Math.min(r.z, HZ1 + .55 * (1 - (r.x / 8) ** 2)) : Math.max(r.z, -31.3)); };
  grid(N, 4, (u, v, i) => { const r = ring[i % N], a = surf(r, beltY(r.z)), b = inner(r); const q = a.clone().lerp(b, v); q.y = a.y + (b.y - a.y) * Math.sin(v * Math.PI / 2); return q; }, M.paint, null, car, false);
  // passaruota
  for (const s of [-1, 1]) for (const a of [AXF, AXR]) {
    const p = []; for (let i = 0; i <= 40; i++) { const t = -.33 + i / 40 * (Math.PI + .66), z = a + Math.cos(t) * 3.6, y = WHEEL_Y + Math.sin(t) * 3.6; const r = ring.reduce((m, q) => q.x * s > 6 && Math.abs(q.z - z) < Math.abs(m.z - z) ? q : m, { z: 1e9 }); if (y > SILL - .1) p.push(surf(r, y, .03)); }
    tube(p, .13, M.plastic, null, car);
    const w = mesh(new THREE.CylinderGeometry(3.62, 3.62, 2.4, 40, 1, true, -Math.PI * .04, Math.PI * 1.08).rotateZ(Math.PI / 2), M.dark, null, V(s * 6.95, WHEEL_Y, a), car); w.material = Object.assign(M.dark.clone(), { side: THREE.DoubleSide }); w.castShadow = false;
    wheel(s, a, car);
  }
  // minigonne, taglio porte, maniglie, specchi
  const side = (z, s) => ring.reduce((m, q) => q.x * s > 5 && Math.abs(q.z - z) < Math.abs(m.z - z) ? q : m, { z: 1e9 });
  for (const s of [-1, 1]) {
    mesh(box(.5, .5, 17.6, .12), M.plastic, null, V(s * 8.05, SILL + .05, -14), car);
    for (const z of [-5.6, -14.2, -22.4]) { const p = []; for (let i = 0; i <= 12; i++) { const y = lerp(SILL + .35, beltY(z) - .05, i / 12); p.push(surf(side(z, s), y, .005)); } tube(p, .03, M.dark, null, car); }
    { const p = []; for (let i = 0; i <= 20; i++) { const z = lerp(-5.6, -22.4, i / 20); p.push(surf(side(z, s), 1.1 + i * .02, .03)); } tube(p, .05, M.paintIn, null, car); }
    for (const z of [-13, -21.2]) mesh(box(.16, .22, 1.3, .07), M.paint, null, surf(side(z, s), 3.9, .12), car);
    const mir = new THREE.Group(); mir.position.set(s * 8.6, 6.0, -7.4); car.add(mir);
    mesh(box(1.5, 1.05, .85, .3), M.paint, null, V(s * .5, .15, 0), mir); mesh(box(.7, .22, .35, .08), M.plastic, null, V(s * -.35, -.3, 0), mir);
    const g = mesh(new THREE.PlaneGeometry(1.2, .8), M.machined, null, V(s * .5, .15, -.44), mir); g.rotation.y = Math.PI;
  }

  /* ---- abitacolo ---- */
  const gb = { hx: 7.4, z0: -31.2, z1: -4.6, bow: .9 }, gt = { hx: 5.75, z0: -28.4, z1: -11.4, bow: .7 }, ROOF = 11.05;
  const per = (g, u) => { const k = Math.floor(u) % 4, t = u % 1, q = 1 - (2 * t - 1) ** 2;
    if (k === 0) return [lerp(-g.hx, g.hx, t), g.z1 + g.bow * q]; if (k === 1) return [g.hx + .18 * q, lerp(g.z1, g.z0, t)];
    if (k === 2) return [lerp(g.hx, -g.hx, t), g.z0 - g.bow * .5 * q]; return [-g.hx - .18 * q, lerp(g.z0, g.z1, t)]; };
  const gs = (u, v, off = 0) => { const a = per(gb, u), b = per(gt, u), x = lerp(a[0], b[0], v), z = lerp(a[1], b[1], v), bul = Math.sin(v * Math.PI) * .35, l = Math.hypot(x, (z + 18) * .6) || 1; return V(x + x / l * (bul + off), lerp(beltY(a[1]) + .1, ROOF, v) + off * .3, z + (z + 18) * .6 / l * (bul * .4 + off)); };
  grid(160, 10, (u, v) => gs(u * 4 % 4, v), M.glass, null, car, false);
  const strip = (u0, u1, mat = M.paint, o = .05) => grid(10, 12, (u, v) => gs((lerp(u0, u1, u) + 4) % 4, v, o), mat, null, car);
  strip(.955, 1.035); strip(3.965, 4.045); strip(1.47, 1.52, M.plastic); strip(3.48, 3.53, M.plastic); strip(1.88, 2.09); strip(2.91, 3.12);
  for (const s of [0, 2]) grid(60, 1, (u, v) => gs(1 + s + u * .9999, v * .045, .05), M.plastic, null, car);
  grid(24, 24, (s, t) => { const S = s * 2 - 1, q = 1 - (2 * t - 1) ** 2; return V(S * (gt.hx + .18 * q), ROOF + .02 + .5 * (1 - S ** 4) * (1 - (2 * t - 1) ** 4), lerp(gt.z0 - gt.bow * .5 * (1 - S * S), gt.z1 + gt.bow * (1 - S * S), t)); }, M.paint, null, car);
  for (const k of [0, 1, 2, 3]) { const p = []; for (let i = 0; i <= 24; i++) p.push(gs(k + i / 24 * .9999, .985, .06)); tube(p, .13, M.paint, null, car); }
  // interni essenziali visibili dai vetri
  const seat = M.loom; mesh(box(13, .4, 24, .1), M.dark, null, V(0, -1.6, -17), car);
  for (const [x, z] of [[-3.5, -15], [3.5, -15]]) { mesh(box(4.4, 1.2, 4.6, .5), seat, null, V(x, 1.6, z), car); const b = mesh(box(4.4, 5.6, 1.2, .5), seat, null, V(x, 4.6, z - 2.6), car); b.rotation.x = -.22; mesh(box(2, 1.3, .7, .3), seat, null, V(x, 8, z - 3.4), car); }
  mesh(box(12.6, 1.2, 4.6, .5), seat, null, V(0, 1.7, -24), car); { const b = mesh(box(12.6, 5, 1.2, .5), seat, null, V(0, 4.4, -26.6), car); b.rotation.x = -.25; }
  mesh(box(13.6, 1.6, 3.6, .5), M.plastic, null, V(0, 4.9, -8), car); { const w = mesh(new THREE.TorusGeometry(1.75, .16, 12, 40), M.loom, null, V(3.5, 5.0, -10.9), car); w.rotation.x = -.42; mesh(box(3, .4, .2, .1), M.loom, null, V(3.5, 5.0, -10.9), car); }

  /* ---- frontale e coda ---- */
  const front = r => r.z > 0, top = d => r => beltY(r.z) - d;
  for (const s of [-1, 1]) {
    const sel = r => front(r) && r.x * s > 4.1 && r.z > 4.6;
    patch(sel, top(1.95), top(.62), .02, M.pan, null, car); patch(r => sel(r) && r.x * s > 4.25, top(1.86), top(.7), .07, M.lamp, null, car);
    for (const x of [5.1, 6.7]) { const r = ring.reduce((m, q) => front(q) && Math.abs(q.x - s * x) < Math.abs(m.x - s * x) ? q : m, { x: 1e9 }), p = surf(r, beltY(r.z) - 1.28, -.02); const l = mesh(new THREE.SphereGeometry(.46, 28, 18), M.machined, null, p, car); l.scale.set(1, .9, .3); const ri = mesh(new THREE.TorusGeometry(.5, .05, 10, 36), M.steel, null, p.clone().add(V(0, 0, .02)), car); ri.lookAt(p.clone().add(V(r.nx, 0, r.nz))); }
    patch(r => r.z < -20 && r.x * s > 5 && r.z < -30.4, 2.6, 5.0, .06, M.tail, null, car);
    patch(r => front(r) && r.x * s > 5.2 && r.z > 5.4, -1.3, -.2, .03, M.plastic, null, car);
  }
  patch(r => front(r) && Math.abs(r.x) < 3.9, top(1.85), top(.75), .03, M.dark, null, car);
  for (let i = 0; i < 4; i++) patch(r => front(r) && Math.abs(r.x) < 3.85, r => beltY(r.z) - 1.75 + i * .26, r => beltY(r.z) - 1.66 + i * .26, .08, M.steel, null, car, 1);
  patch(r => front(r) && Math.abs(r.x) < 4.7, -1.55, .1, .03, M.dark, null, car); for (let i = 0; i < 5; i++) patch(r => front(r) && Math.abs(r.x) < 4.6, -1.42 + i * .32, -1.32 + i * .32, .07, M.plastic, null, car, 1);
  const plate = label(512, 110, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4fa0'; g.fillRect(0, 0, 44, h); g.fillRect(w - 44, 0, 44, h); g.fillStyle = '#111'; g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.fillText('DIDATTICA', w / 2, 86, 400); });
  sticker(plate, 5.2, 1.1, V(0, .75, 7.75), car); sticker(plate, 5.2, 1.1, V(0, 2.2, -32.75), car, [0, Math.PI, 0]);
  mesh(cylZ(.32, 1.6), M.steel, null, V(5, -2.25, -32.4), car); mesh(cylZ(.26, 1.62), M.dark, null, V(5, -2.25, -32.42), car);
  mesh(box(12, .3, 36, .1), M.dark, null, V(0, SILL + .25, -13), car);

  /* ---- vano motore ---- */
  const lin = M.paintIn;
  mesh(box(15, 7.2, .25, .05), lin, null, V(0, 1.6, -3.55), bay);
  mesh(box(9.5, 3.4, .22, .1), M.liningHood, null, V(0, 2.6, -3.36), bay);
  for (const s of [-1, 1]) {
    mesh(box(.25, 5.6, 5.4, .05), lin, null, V(s * 6.5, 1.6, -.8), bay); { const q = mesh(box(.25, 5.0, 4.0, .05), lin, null, V(s * 6.05, 1.3, 3.75), bay); q.rotation.y = -s * .3; }; mesh(box(.9, 1.3, 9.2, .15), lin, null, V(s * 5.3, -.9, 1.4), bay);
    mesh(box(.5, .16, 5.2, .05), lin, null, V(s * 6.4, 4.5, -.7), bay).rotation.x = .085;
    mesh(cyl(1.5, 4.4, 40, 1.8), lin, 'strut', V(s * 5.75, 1.7, -1.55), bay); mesh(cyl(1.15, .22, 40), M.dark, 'strut', V(s * 5.75, 3.95, -1.55), bay); mesh(cyl(.55, .3, 32), M.rubber, 'strut', V(s * 5.75, 4.08, -1.55), bay); mesh(cyl(.18, .5, 6), M.steel, 'strut', V(s * 5.75, 4.25, -1.55), bay);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; bolt(V(s * 5.75 + Math.cos(a) * .86, 4.1, -1.55 + Math.sin(a) * .86), V(0, 1, 0), .11, bay); }
  }
  mesh(box(10.2, .5, .9, .12), lin, null, V(0, 3.45, 5.45), bay); mesh(box(10.8, .5, .6, .1), lin, null, V(0, -1.9, 5.2), bay);
  mesh(box(10.2, .08, 1.35, .03), M.plastic, null, V(0, 3.72, 5.3), bay); for (let i = 0; i < 6; i++) mesh(cyl(.12, .04, 16), M.dark, null, V(-4.6 + i * 1.84, 3.78, 5.45), bay);
  mesh(box(.7, .3, .4, .06), M.steel, 'hood', V(0, 3.82, 5.3), bay);
  // vaschetta parabrezza e tergicristalli
  grid(20, 3, (u, v) => { const x = lerp(-7.5, 7.5, u); return V(x, lerp(5.02, 5.3, v), lerp(-3.25, -4.75 + .9 * (1 - (2 * u - 1) ** 2) * .9, v)); }, M.plastic, null, car);
  for (const [x, l] of [[-4.6, 5.8], [1.4, 5.2]]) tube([V(x, 5.45, -4.1), V(x + l * .5, 5.75, -4.35), V(x + l, 5.9, -4.8)], .07, M.loom, null, car);

  /* radiatore ed elettroventola */
  const fins = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#5b6064'; g.fillRect(0, 0, w, h); g.fillStyle = '#17191b'; for (let i = 0; i < 16; i++) g.fillRect(0, i * 8, w, 4); g.fillStyle = '#8d9296'; for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 2, h); }), metalness: .6, roughness: .5 }); fins.map.repeat.set(5, 3);
  mesh(new THREE.BoxGeometry(7.6, 4.5, .4), fins, 'radiator', V(0, .9, 4.95), bay);
  for (const s of [-1, 1]) mesh(box(.6, 4.7, .6, .12), M.plastic, 'radiator', V(s * 4.05, .9, 4.95), bay);
  const shroud = new THREE.Shape(); shroud.moveTo(-3.9, -2.2); shroud.lineTo(3.9, -2.2); shroud.lineTo(3.9, 2.2); shroud.lineTo(-3.9, 2.2); shroud.closePath(); const fx = -.9; shroud.holes.push(new THREE.Path().absarc(fx, 0, 1.95, 0, Math.PI * 2));
  mesh(new THREE.ExtrudeGeometry(shroud, { depth: .22, bevelEnabled: false, curveSegments: 40 }), M.plastic, 'fan', V(0, .9, 4.4), bay);
  const fan = new THREE.Group(); fan.position.set(fx, .9, 4.42); bay.add(fan); mesh(cylZ(.55, .4), M.plastic, 'fan', null, fan);
  for (let i = 0; i < 7; i++) { const h = new THREE.Group(); h.rotation.z = i / 7 * Math.PI * 2; fan.add(h); const b = mesh(box(.62, 1.4, .05, .02), M.plastic, 'fan', V(0, 1.18, 0), h); b.rotation.y = .5; }
  for (let i = 0; i < 3; i++) { const b = mesh(box(.12, 3.9, .08, .02), M.plastic, 'fan', V(fx, .9, 4.33), bay); b.rotation.z = i * Math.PI / 3; } mesh(cylZ(.42, .3), M.pan, 'fan', V(fx, .9, 4.24), bay);

  /* batteria */
  const B = V(4.35, 2.35, -1.15); // più interna del duomo
  B.x = 3.9; mesh(box(1.75, 1.75, 2.5, .08), M.pan, 'battery', B, bay); mesh(box(1.79, .3, 2.54, .06), M.plastic, 'battery', B.clone().add(V(0, .82, 0)), bay);
  sticker(label(256, 180, (g, w, h) => { g.fillStyle = '#e9ecee'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3261e'; g.fillRect(0, 0, w, 44); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.fillText('BATTERIA', 14, 33); g.fillStyle = '#111'; g.font = 'bold 44px Arial'; g.fillText('12 V', 14, 96); g.font = '28px Arial'; g.fillText('60 Ah  540 A', 14, 140); }), 1.4, 1.0, B.clone().add(V(0, -.12, 1.26)), bay);
  for (const [z, m, c] of [[-.85, M.brass, '+'], [.85, M.steel, '-']]) { mesh(cyl(.13, .26, 20), M.steel, 'battery', B.clone().add(V(-.5, 1.08, z)), bay); mesh(box(.42, .2, .34, .05), c === '+' ? new THREE.MeshStandardMaterial({ color: 0xb01c1c, roughness: .5 }) : M.steel, 'battery', B.clone().add(V(-.5, 1.12, z)), bay); }
  const red = new THREE.MeshStandardMaterial({ color: 0xa81b1b, roughness: .6 });
  tube([B.clone().add(V(-.6, 1.15, -.85)), V(3.0, 3.6, -2.5), V(4.5, 3.6, -2.9), V(5.0, 3.5, 1)], .08, red, 'battery', bay); tube([B.clone().add(V(-.6, 1.15, .85)), V(2.9, 3.0, .3), V(3.0, 1.2, .8)], .08, M.loom, 'battery', bay);
  /* fusibili, centralina, serbatoi */
  mesh(box(1.5, .9, 2.1, .1), M.plastic, 'fuse', V(5.35, 3.3, 1.55), bay); mesh(box(1.54, .16, 2.14, .06), M.cover, 'fuse', V(5.35, 3.78, 1.55), bay);
  sticker(label(200, 280, (g, w, h) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, w, h); g.strokeStyle = '#333'; g.font = '20px Arial'; g.fillStyle = '#222'; g.fillText('FUSIBILI', 50, 28); for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) { g.strokeRect(18 + c * 58, 44 + r * 28, 46, 18); g.fillText([10, 15, 20, 5][(r + c) % 4] + 'A', 24 + c * 58, 60 + r * 28); } }), .9, 1.3, V(5.35, 3.865, 1.55), bay, [-Math.PI / 2, 0, 0]);
  mesh(box(1.9, .34, 1.4, .05), M.alu, 'ecu', V(-3.7, 3.55, -2.45), bay); for (let i = 0; i < 9; i++) mesh(box(.05, .12, 1.3, .01), M.alu, 'ecu', V(-4.5 + i * .2, 3.76, -2.45), bay);
  for (const x of [-.45, .45]) mesh(box(.7, .3, .4, .04), M.plastic, 'ecu', V(-3.7 + x, 3.55, -1.6), bay);
  tube([V(-4.1, 3.55, -1.4), V(-3.6, 3.5, -.9), V(-2.4, 3.9, -1.1), V(-1.2, 3.95, -1.5)], .16, M.loom, 'ecu', bay, 4); tube([V(-3.2, 3.55, -1.4), V(-2.9, 3.4, -1.1), V(0, 3.6, -2.3), V(3, 3.4, -2.8), V(5.6, 3.6, -.2), V(5.4, 3.5, .6)], .13, M.loom, 'ecu', bay, 4);
  const liquid = (x, y, z, w, h, d, m, id, lvl, cap) => { mesh(box(w, h, d, .22), M.tank, id, V(x, y, z), bay).castShadow = false; mesh(box(w - .12, h * lvl, d - .12, .15), m, id, V(x, y - h * (1 - lvl) / 2 + .03, z), bay); mesh(cyl(.32, .3, 28), cap, id, V(x, y + h / 2 + .14, z), bay); mesh(cyl(.36, .06, 28), cap, id, V(x, y + h / 2 + .06, z), bay); };
  liquid(-5.35, 3.2, 1.7, 1.45, 1.5, 1.7, M.coolant, 'tank', .55, M.plastic); liquid(-5.0, 2.55, 4.0, 1.2, 1.9, 1.1, M.washer, 'washer', .6, new THREE.MeshStandardMaterial({ color: 0x1c5fae, roughness: .5 }));
  sticker(label(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#eceee9'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 26px Arial'; g.fillText('MAX ─', 20, 44); g.fillText('MIN ─', 20, 100); }), .6, .6, V(-4.61, 3.2, 1.7), bay, [0, Math.PI / 2, 0]);
  liquid(3.6, 4.0, -2.75, .9, .6, .7, M.brakeFl, 'brake', .7, M.yellow); mesh(cylZ(.95, .55), M.pan, 'brake', V(3.6, 3.1, -3.1), bay); mesh(cylZ(.24, 1.1), M.alu, 'brake', V(3.6, 3.4, -2.6), bay);
  /* scatola filtro */
  const air = V(4.0, 2.9, 3.35); mesh(box(2.3, 1.1, 1.7, .16), M.plastic, 'airbox', air, bay); mesh(box(2.36, .5, 1.76, .16), M.cover, 'airbox', air.clone().add(V(0, .72, 0)), bay);
  for (let i = 0; i < 5; i++) mesh(box(.06, .05, 1.4, .02), M.cover, 'airbox', air.clone().add(V(-.8 + i * .4, .98, 0)), bay); for (const x of [-.9, .9]) for (const z of [-.9, .9]) mesh(box(.22, .3, .06, .02), M.steel, 'airbox', air.clone().add(V(x, .45, z)), bay);
  tube([air.clone().add(V(.2, .1, .8)), V(4.3, 3.2, 4.9), V(4.5, 3.4, 5.9)], .36, M.plastic, 'airbox', bay);

  /* ---- cofano ---- */
  const hood = new THREE.Group(), hy = beltY(HZ0) + .16; hood.position.set(0, hy, HZ0); car.add(hood);
  const hf = (o, k = 1) => (s, t) => { const S = s * 2 - 1, z = lerp(HZ0, HZ1 + .55 * (1 - S * S * .67) - .03, t); const crease = .07 * Math.exp(-(((Math.abs(S) - .62) / .07) ** 2)); return V(S * (hxAt(Math.min(z, HZ1 + .5)) - .03) * k, beltY(Math.min(z, 7.6)) + .16 + .42 * (1 - S ** 4) * Math.sin(Math.min(1, t * 6 + .25) * Math.PI / 2) * (1 - .5 * t ** 6) + crease - o - hy, z - HZ0); };
  grid(48, 48, hf(0), M.paint, 'hood', hood); grid(32, 32, hf(.18, .97), M.paintIn, 'hood', hood); grid(24, 24, (s, t) => { const q = hf(.24, .84)(s, .1 + t * .74); return q; }, M.liningHood, 'hood', hood);
  for (const s of [-1, 1]) mesh(box(.3, .12, 1.2, .04), M.steel, 'hood', V(s * 5.9, -.25, .3), hood);
  const prop = new THREE.Group(); prop.position.set(-5.3, 3.75, 4.9); bay.add(prop); const rod = mesh(cyl(.06, 1, 12).translate(0, .5, 0), M.steel, 'hood', null, prop);

  return { group: car, bay, hood, fan, prop, rod, air, tail: V(5, -2.2, -33.6) };
}

function wheel(s, z, parent) {
  const g = new THREE.Group(); g.position.set(s * 7.55, WHEEL_Y, z); if (s < 0) g.rotation.y = Math.PI; parent.add(g);
  const prof = [[2.1, -.95], [2.75, -1.0], [3.0, -.9], [3.13, -.65], [3.15, 0], [3.13, .65], [3.0, .9], [2.75, 1.0], [2.1, .95]].map(p => new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(prof, 64).rotateZ(-Math.PI / 2), M.tyre, null, null, g);
  for (const x of [-.5, -.17, .17, .5]) mesh(new THREE.TorusGeometry(3.135, .035, 6, 64).rotateY(Math.PI / 2), M.dark, null, V(x, 0, 0), g);
  const rim = [[1.95, -.9], [2.12, -.95], [2.0, -.5], [1.9, .5], [2.1, .9], [2.17, .98], [2.02, .95]].map(p => new THREE.Vector2(...p));
  const r = mesh(new THREE.LatheGeometry(rim, 64).rotateZ(-Math.PI / 2), M.alu, null, null, g); r.material = Object.assign(M.steel.clone(), { side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) for (const d of [-.16, .16]) { const h = new THREE.Group(); h.rotation.x = i / 5 * Math.PI * 2 + d; g.add(h); mesh(box(.28, 1.75, .3, .08), M.steel, null, V(.68, 1.15, 0), h); }
  mesh(cylX(.55, .35), M.steel, null, V(.7, 0, 0), g); mesh(cylX(.28, .4), M.pan, null, V(.72, 0, 0), g); for (let i = 0; i < 5; i++) bolt(V(.88, Math.cos(i * 1.257) * .4, Math.sin(i * 1.257) * .4), V(1, 0, 0), .07, g);
  mesh(cylX(1.5, .16, 56), M.forged, null, V(.1, 0, 0), g); mesh(box(.5, 1.3, .8, .15), new THREE.MeshStandardMaterial({ color: 0x8f2a22, roughness: .5 }), null, V(.15, .7, -1.05), g);
}

export function buildWorkshop() {
  const w = new THREE.Group();
  const floor = canvasTex(1024, 1024, (g, W, H) => { g.fillStyle = '#5d6163'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { const v = 95 + Math.random() * 50; g.fillStyle = `rgba(${v},${v},${v},.10)`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, Math.random() * 2.2, 0, 7); g.fill(); } for (let i = 0; i < 14; i++) { const x = Math.random() * W, y = Math.random() * H, r = 14 + Math.random() * 50, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(25,25,25,.16)'); q.addColorStop(1, 'rgba(25,25,25,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  floor.repeat.set(4, 4); const f = mesh(new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floor, roughness: .42, metalness: .1 }), null, V(0, GROUND, -13), w); f.castShadow = false;
  const yl = new THREE.MeshStandardMaterial({ color: 0xd9a514, roughness: .5 }); for (const x of [-14, 14]) mesh(new THREE.BoxGeometry(.5, .02, 54), yl, null, V(x, GROUND + .015, -11), w).castShadow = false;
  const wall = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, W, H) => { g.fillStyle = '#a9adab'; g.fillRect(0, 0, W, H); g.fillStyle = '#35505f'; g.fillRect(0, H * .64, W, H); g.fillStyle = '#d9a514'; g.fillRect(0, H * .625, W, 8); }), roughness: .85 });
  for (const [x, z, r] of [[0, -58, 0], [-52, -13, Math.PI / 2], [52, -13, -Math.PI / 2], [0, 42, Math.PI]]) { const m = mesh(new THREE.PlaneGeometry(110, 34), wall, null, V(x, GROUND + 17, z), w); m.rotation.y = r; m.castShadow = false; }
  const lift = new THREE.MeshStandardMaterial({ color: 0x2b5f8a, metalness: .3, roughness: .45 });
  for (const s of [-1, 1]) { mesh(box(1.8, 27, 2.6, .1), lift, null, V(s * 17.5, GROUND + 13.5, -14), w); mesh(box(4, .2, 5, .05), M.pan, null, V(s * 17.5, GROUND + .1, -14), w); mesh(box(1.4, 2, 2, .1), M.pan, null, V(s * 16.4, GROUND + 3, -14), w); }
  mesh(box(37, 1.4, 1.6, .1), lift, null, V(0, GROUND + 27, -14), w);
  // carrello attrezzi e banco
  const cart = new THREE.Group(); cart.position.set(-13.5, GROUND, 9); cart.rotation.y = .5; w.add(cart); const cr = new THREE.MeshStandardMaterial({ color: 0x9c1f1a, metalness: .3, roughness: .35 });
  mesh(box(6.5, 7.4, 4, .15), cr, 'toolcart', V(0, 4.6, 0), cart); mesh(box(6.7, .25, 4.2, .08), M.rubber, 'toolcart', V(0, 8.4, 0), cart); for (let i = 0; i < 6; i++) { mesh(box(6, .06, .06, .02), M.dark, null, V(0, 1.9 + i * 1.12, 2.01), cart); mesh(box(5.4, .14, .16, .04), M.steel, 'toolcart', V(0, 2.65 + i * 1.12, 2.08), cart); }
  for (const x of [-2.7, 2.7]) for (const z of [-1.5, 1.5]) mesh(cylX(.55, .4), M.rubber, null, V(x, .55, z), cart); for (let i = 0; i < 5; i++) { const k = mesh(box(.26, .08, 2.2 - i * .2, .03), M.steel, 'toolcart', V(-2.2 + i * .5, 8.57, 0), cart); mesh(new THREE.TorusGeometry(.2, .07, 8, 18).rotateX(Math.PI / 2), M.steel, null, V(-2.2 + i * .5, 8.57, 1.1 - i * .1), cart); }
  const bench = new THREE.Group(); bench.position.set(-46, GROUND, -20); w.add(bench); mesh(box(6, .5, 34, .05), new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: .7 }), null, V(0, 8.8, 0), bench); for (const z of [-15, -5, 5, 15]) mesh(box(5, 8.4, 5, .1), lift, null, V(0, 4.3, z), bench);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const t = mesh(new THREE.TorusGeometry(2.3, .95, 14, 36), M.tyre, null, V(-16 + i * 7, GROUND + 3.3 + j * .0 + (j % 2) * 7, -54 - (j > 1 ? 2.2 : 0)), w); t.castShadow = false; }
  // plafoniere
  const em = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (const x of [-15, 0, 15]) for (const z of [-34, -14, 8]) { mesh(new THREE.BoxGeometry(1.6, .3, 12), em, null, V(x, 28.5, z), w).castShadow = false; }
  const ceil = mesh(new THREE.PlaneGeometry(110, 110).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4c5154, roughness: 1 }), null, V(0, 30.5, -10), w); ceil.castShadow = false;
  return w;
}
