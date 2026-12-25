// Quello che si vede SULL'AUTO quando è elettrica o ibrida: vano anteriore e sottoscocca. Il banco sta in hv3d.js.
import * as THREE from 'three';
import { M } from './materials.js';
import { mesh, box, cyl, cylX, tube, bolt } from './engine3d.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), std = o => new THREE.MeshStandardMaterial(o);
export function buildPower(kind) {
  const g = new THREE.Group(), bay = new THREE.Group(), low = new THREE.Group(), or = std({ color: 0xf07a18, roughness: .5 }), alu = std({ color: 0xb4babd, metalness: .6, roughness: .4 }), grey = std({ color: 0x8d969b, metalness: .6, roughness: .45 }), pack = std({ color: 0x3b4246, metalness: .45, roughness: .55 }); g.add(bay, low);
  const cable = (pts, r = .13, p = bay) => tube(pts, r, or, 'vcable', p), plug = (at, p = bay, d = [.42, .3, .36]) => mesh(box(...d, .06), or, 'vcable', at, p);
  const ribs = (n, x0, dx, y, z, d, m, info) => { for (let i = 0; i < n; i++) mesh(box(.07, .12, d, .02), m, info, V(x0 + i * dx, y, z), bay); };
  if (kind === 'bev') {
    // gruppo di trazione: motore, riduttore, semiassi
    mesh(cylX(1.35, 2.9, 56), alu, 'vmotor', V(-1.0, -.1, .9), bay); for (let i = 0; i < 9; i++) mesh(cylX(1.42, .08, 56), alu, 'vmotor', V(-2.2 + i * .3, -.1, .9), bay); mesh(cylX(1.2, .3, 48), grey, 'vmotor', V(-2.55, -.1, .9), bay);
    mesh(box(1.3, 2.9, 3.1, .4), M.alu, 'vgear', V(1.1, -.35, .5), bay); for (const [y, z] of [[.9, -.7], [.9, 1.7], [-1.5, -.7], [-1.5, 1.7]]) bolt(V(1.76, y, z), V(1, 0, 0), .13, bay);
    mesh(cylX(.2, 14, 22), M.steel, 'vwheel', V(0, -.75, -1.1), bay); for (const s of [-1, 1]) mesh(cylX(.46, .9, 28), M.rubber, 'vwheel', V(s * (s > 0 ? 2.6 : 3.4), -.75, -1.1), bay);
    for (const [x, z] of [[-3.1, .9], [2.2, .9]]) mesh(box(.7, .5, 1, .12), M.rubber, null, V(x, -.9, z), bay);
    // elettronica sopra il motore
    mesh(box(3.9, 1.05, 2.7, .16), alu, 'vinv', V(-.7, 2.0, .9), bay); mesh(box(3.6, .14, 2.4, .06), grey, 'vinv', V(-.7, 2.58, .9), bay); ribs(11, -2.2, .3, 2.7, .9, 2.0, grey, 'vinv'); for (const x of [-2.45, 1.05]) for (const z of [-.25, 2.05]) bolt(V(x, 2.62, z), V(0, 1, 0), .1, bay);
    mesh(box(1.7, .8, 2.0, .12), grey, 'vdcdc', V(2.35, 2.05, .75), bay); for (let i = 0; i < 6; i++) mesh(box(.07, .1, 1.7, .02), M.alu, 'vdcdc', V(1.75 + i * .24, 2.49, .75), bay);
    mesh(cylX(.62, 1.7, 36), alu, 'vcomp', V(-.7, -.1, 3.1), bay); plug(V(-.7, .55, 3.1));
    mesh(box(2.3, .9, 1.5, .14), M.plastic, 'vobc', V(3.95, 2.7, 3.35), bay);
    for (const x of [-1.3, -.9, -.5]) { cable([V(x, 1.5, -.4), V(x, .9, -.75), V(x, .6, -.2)], .12); }
    plug(V(-1.9, 1.95, 2.35)); cable([V(-1.9, 1.95, 2.5), V(-1.9, 1.7, 3.3), V(-1.3, .9, 3.4), V(-.75, .62, 3.15)], .1); plug(V(1.45, 2.05, 1.9)); cable([V(1.45, 2.05, 2.05), V(2.0, 2.2, 2.8), V(2.85, 2.65, 3.2)], .11);
    for (const s of [0, .45]) cable([V(-2.7 - s * .2, 1.9, .2), V(-3.6 - s, 1.7, -.6), V(-3.7 - s, .2, -2.0), V(-3.4 - s, -1.5, -3.6), V(-2.6 - s, -1.75, -6.2)], .15); plug(V(-2.75, 1.95, .2), bay, [.4, .4, .9]);
    // batteria di trazione sotto il pianale
    mesh(box(11.8, .95, 15.6, .22), pack, 'vpack', V(0, -1.85, -14), low); for (let i = 0; i < 7; i++) mesh(box(11.4, .1, .22, .04), grey, 'vpack', V(0, -2.36, -7.4 - i * 2.2), low); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { mesh(box(.6, .16, .6, .04), M.steel, 'vpack', V(s * 6.05, -2.15, -7 - i * 2), low); bolt(V(s * 6.05, -2.24, -7 - i * 2), V(0, -1, 0), .15, low); }
    mesh(box(4.4, .1, 2.6, .05), M.alu, 'vpack', V(0, -2.4, -14), low);
  } else {
    // ibrido: il motore a benzina resta, il cambio ha due macchine elettriche e sopra c'è l'inverter
    const X = 3.0; mesh(cylX(1.35, 2.2, 52), alu, 'vmotor', V(X + .2, .1, .1), bay); for (let i = 0; i < 6; i++) mesh(cylX(1.42, .09, 52), alu, 'vmotor', V(X - .6 + i * .32, .1, .1), bay);
    mesh(box(2.3, .95, 1.9, .14), alu, 'vinv', V(X + .55, 2.05, .25), bay); for (let i = 0; i < 7; i++) mesh(box(.07, .12, 1.5, .02), grey, 'vinv', V(X - .3 + i * .28, 2.58, .25), bay);
    for (const z of [-.3, .1, .5]) cable([V(X - .65, 2.0, z), V(X - .95, 1.6, z), V(X - .5, 1.25, z)], .11); plug(V(X - .6, 2.05, .1), bay, [.3, .36, 1.1]);
    for (const s of [0, .4]) cable([V(X + 1.75, 2.0, -.2 - s), V(X + 2.0, 1.2, -1.0 - s), V(X + .8 + s, -.6, -3.2), V(3.2 + s, -1.45, -6), V(3.2 + s, -1.45, -12), V(3.2 + s, -1.45, -17.9)], .14);
    mesh(box(4.6, .9, 5.0, .2), pack, 'vpack', V(3.0, -1.6, -20.4), low); for (let i = 0; i < 4; i++) mesh(box(4.4, .1, .2, .04), grey, 'vpack', V(3.0, -2.08, -18.8 - i * 1.1), low); plug(V(3.4, -1.45, -17.85), low, [.9, .4, .3]);
  }
  return { group: g, dispose() { g.traverse(o => o.geometry?.dispose()); g.removeFromParent(); } };
}
