import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { M, canvasTex } from './materials.js';
import { buildEngine, tube, clamp } from './engine3d.js';
import { buildGearbox } from './gearbox3d.js';
import { buildBrakes, buildSuspension, buildExhaust, buildUnderbody } from './chassis3d.js';
import { buildCabinUnit } from './cabin3d.js';
import { buildFluids } from './fluids3d.js';
import { buildFeed } from './feed3d.js';
import { buildElec } from './elec3d.js';
import { buildEmis } from './emis3d.js';
import { buildNet } from './net3d.js';
import { buildCare } from './care3d.js';
import { buildTrans } from './trans3d.js';
import { buildHv } from './hv3d.js';
import { buildPower } from './power3d.js';
import { buildCar, buildWorkshop, GROUND } from './car3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const VIEWS = {
  car:   { pos: V(20, 9.5, 25), at: V(0, 1.6, -9), min: 14, max: 48 },
  bay:   { pos: V(0, 14.2, 11.6), at: V(0, 1.6, .9), min: 4, max: 26 },
  bench: { pos: V(-6.4, 5.2, 9.6), at: V(0, 1.3, 0), min: 3.5, max: 34 },
  lift:  { pos: V(12, -1.2, 9), at: V(0, 10.6, -9), min: 5, max: 44 },
  cabin: { pos: V(3.5, 8.75, -15.3), at: V(3.42, 8.45, -14.6), min: .3, max: 1.3, fov: 64 },
  tail:  { pos: V(17, 5.5, -53), at: V(1.5, 1.6, -30), min: 6, max: 34 }
};
export const SLOW = 14;                      // il movimento degli organi è rallentato per essere leggibile

export class Scene3D {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    this.ratio = Math.min(devicePixelRatio || 1, 1.75);
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x2b2f32);
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .03).texture; s.environmentIntensity = .55;
    this.cam = new THREE.PerspectiveCamera(38, 1, .3, 220);
    const c = this.ctl = new OrbitControls(this.cam, canvas); c.enableDamping = true; c.dampingFactor = .08; c.maxPolarAngle = Math.PI * .505; c.addEventListener('start', () => { this.fly = null; });
    const sun = this.sun = new THREE.DirectionalLight(0xfff4e4, 2.0); sun.position.set(9, 27, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5; s.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0xcfe2ff, .45); fill.position.set(-16, 14, 6); s.add(fill);
    this.lamp = new THREE.SpotLight(0xffffff, 0, 40, .7, .8, 1.2); this.lamp.position.set(-3, 13, 9); s.add(this.lamp, this.lamp.target);
    this.shop = buildWorkshop(); s.add(this.shop); this.car = buildCar(); s.add(this.car.group);
    this.under = buildUnderbody(); this.exh = buildExhaust(false, true); this.car.group.add(this.under, this.exh.group); this.carY = 0; this.anch = {};
    this.cabLamp = new THREE.PointLight(0xffffff, 0, 30, 1.0); this.cabLamp.position.set(.5, 10, -14.5); s.add(this.cabLamp);
    this.trouble = new THREE.PointLight(0xfff2dd, 0, 40, 1.1); this.trouble.position.set(3, 3, -4); s.add(this.trouble);
    this.smoke = this.makeSmoke(70); this.steam = this.makeSmoke(40);
    this.hoodA = 0; this.view = 'car'; this.fanA = 0; this.angle = 0; this.ray = new THREE.Raycaster(); this.jump('car');
    this.resize();
  }
  makeSmoke(n) {
    const t = canvasTex(64, 64, (g, w) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
    const a = []; for (let i = 0; i < n; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); sp.userData.life = i / n; sp.visible = false; this.scene.add(sp); a.push(sp); } return a;
  }
  puff(list, on, color, at, vel, size, dt, alpha) {
    for (const s of list) {
      const u = s.userData; u.life += dt * .42;
      if (u.life >= 1) { u.life %= 1; u.on = on; s.material.color.set(color); s.position.copy(at).add(V((Math.random() - .5) * size * .6, 0, (Math.random() - .5) * size * .6)); u.v = vel.clone().add(V((Math.random() - .5) * .9, Math.random() * .5, (Math.random() - .5) * .9)); }
      s.visible = !!u.on; if (!u.on) continue; s.position.addScaledVector(u.v, dt * (1.3 - u.life)); s.scale.setScalar(size * (.5 + u.life * 2.6)); s.material.opacity = alpha * Math.sin(Math.PI * Math.min(1, u.life * 1.1 + .06));
    }
  }
  setEngine(kind, diesel) {
    const st = this.engine ? { ...this.engine.st } : { cover: true, head: true, section: false, bench: this.view === 'bench' };
    if (this.engine) { this.engine.dispose(); this.hoses.removeFromParent(); }
    const e = this.engine = buildEngine(kind, diesel); this.scene.add(e.group); e.set(st);
    const h = this.hoses = new THREE.Group(), bx = e.length / 2, a = e.thermo; this.car.bay.add(h);
    tube([a, a.clone().add(V(.1, .02, .5)), V(bx + .5, 3.2, 3.2), V(3.5, 2.9, 3.6), V(3.95, 2.5, 4.65)].slice(0, 5), .2, M.rubber, 'hose', h); clamp(a.clone().add(V(0, 0, .1)), V(0, 0, 1), .22, h);
    const p = e.pump; tube([p, V(p.x - .4, .7, 1.6), V(-3.6, -.3, 3.2), V(-4.05, -.7, 4.7)], .22, M.rubber, 'hose', h);
    tube([V(-5.0, 2.6, 1.7), V(-4.3, 1.9, 1.6), V(-3.7, 1.7, 3), V(-4.05, 2.4, 4.7)], .1, M.rubber, 'hose', h);
    const t = e.throttle, q = this.car.air; tube([t.clone().add(V(.12, 0, 0)), t.clone().add(V(.7, .05, .1)), V((t.x + q.x) / 2 + .2, Math.max(t.y, 3.4), 2.0), V(q.x - 1.5, 3.62, q.z - .3), q.clone().add(V(-1.1, .72, -.1))], .27, M.rubber, 'intake', h, 3.4);
    clamp(t.clone().add(V(.22, 0, 0)), V(1, 0, 0), .3, h);
    this.markMat = null; this.hover(null);
  }
  setUnit(mod, kind) {
    if (this.box) { this.box.dispose(); this.box = null; } this.mod = mod; this.hover(null); if (mod === 'engine') return;
    this.box = mod === 'gear' ? buildGearbox(kind) : mod === 'brakes' ? buildBrakes(kind) : mod === 'susp' ? buildSuspension(kind) : mod === 'cabin' ? buildCabinUnit(kind) : mod === 'fluids' ? buildFluids(kind) : mod === 'feed' ? buildFeed(kind) : mod === 'elec' ? buildElec(kind) : mod === 'hv' ? buildHv(kind) : mod === 'emis' ? buildEmis(kind) : mod === 'trans' ? buildTrans(kind) : mod === 'net' ? buildNet(kind) : mod === 'care' ? buildCare(kind) : buildExhaust(kind === 'd'); this.boxKind = kind; this.scene.add(this.box.group); this.box.group.visible = false;
  }
  // auto elettrica o ibrida: nel vano, sotto e nell'abitacolo c'è solo quello che ha davvero
  setPower(kind) {
    if (this.power) { this.power.dispose(); this.power = null; } this.pk = kind || null; const bev = kind === 'bev'; if (kind) { this.power = buildPower(kind); this.car.group.add(this.power.group); }
    this.car.bay.traverse(o => { if (o.userData.info === 'airbox') o.visible = !bev; }); this.under.traverse(o => { if (o.userData.info === 'fueltank') o.visible = !bev; }); this.hoses.visible = this.car.tip.visible = !bev; this.car.cabinIn.pedals[0].visible = !kind;
  }
  // al banco l'organo sta da solo; nelle altre viste freni, sospensioni e scarico sono montati sull'auto
  mount() {
    const b = this.box, m = this.mod, ch = b && !['gear', 'engine', 'cabin', 'fluids', 'feed', 'elec', 'hv', 'emis', 'trans', 'net', 'care'].includes(m), bench = this.view === 'bench', rear = this.boxKind === 'drum' || this.boxKind === 'rear', on = ch && !bench; this.exh.group.visible = m !== 'exhaust' && this.pk !== 'bev';
    this.under.userData.susR.group.visible = !(on && m === 'susp' && !rear); this.car.wheels.forEach(([w, s, a]) => w.parent.visible = !(on && m !== 'exhaust' && s > 0 && (a < -5) === rear)); if (!b) return; b.group.visible = bench || on;
    if (!ch) return; (on ? this.car.group : this.scene).add(b.group); b.group.position.set(0, 0, 0); if (m === 'exhaust') b.carMode(on); else if (on) b.group.position.set(7.55, -.35, rear ? -26.6 : -1.4); b.set({ bench });
  }
  anchor(id, p) { let o = this.anch[id]; if (!o) { o = this.anch[id] = new THREE.Object3D(); this.car.group.add(o); } o.position.copy(p); return o; }
  get unit() { return this.box || this.engine; }           // organo esaminato al banco
  frame() { const u = this.unit; if (this.view !== 'bench') return; const d = u.reach() * 1.72 * Math.max(1, 1.2 / this.cam.aspect), dir = this.cam.position.clone().sub(this.ctl.target).normalize(), at = u.at ? u.at.clone() : V(u.shift(), this.box ? .5 : 1.5, 0); this.fly = { t: 0, p0: this.cam.position.clone(), a0: this.ctl.target.clone(), p1: at.clone().addScaledVector(dir, d), a1: at, q: { ...VIEWS.bench, max: u.max || 34 } }; }
  jump(v) { const q = VIEWS[v]; this.cam.position.copy(this.fit(q)); this.ctl.target.copy(q.at); this.ctl.minDistance = q.min; this.ctl.maxDistance = q.max; this.ctl.update(); }
  fit(q) { const k = Math.max(1, 1.25 / (this.cam.aspect || 1.5)); return q.pos.clone().sub(q.at).multiplyScalar(k).add(q.at); }
  setView(v, instant) {
    if (v === 'cabin' || this.view === 'cabin') instant = true; this.view = v; const cb = v === 'cabin', gm = this.car.glassMat; this.cam.fov = VIEWS[v].fov || 38; this.cam.near = cb ? .08 : .3; gm.userData.o ??= gm.opacity; gm.opacity = cb ? .06 : gm.userData.o; this.cabLamp.intensity = cb ? 26 : 0; this.offset(); const q = VIEWS[v], bench = v === 'bench';
    this.car.group.visible = !bench; this.engine.group.visible = !(bench && this.box) && this.pk !== 'bev'; if (this.box) this.box.group.visible = bench; if (!bench && this.box) for (const id of [...this.box.off]) this.box.setOff(id, false); this.mount(); this.ctl.maxPolarAngle = Math.PI * (v === 'lift' ? .93 : cb ? .72 : .505); if (!bench) for (const id of [...this.engine.off]) if (id !== 'cover' || this.box) this.engine.setOff(id, false); this.engine.set({ bench, ...(bench ? {} : { section: false }) });
    this.ctl.minDistance = 1; this.ctl.maxDistance = 90;
    const u = this.unit, at = bench ? (u.at || V(0, 1.3, 0)) : q.at;
    if (bench && u.at && !instant) this.fly = { t: 0, p0: this.cam.position.clone(), a0: this.ctl.target.clone(), p1: at.clone().addScaledVector(u.dir.clone().normalize(), u.reach() * 1.72 * Math.max(1, 1.2 / this.cam.aspect)), a1: at, q: { ...q, max: u.max || 34 } }; else if (instant) { this.fly = null; this.jump(v); } else this.fly = { t: 0, p0: this.cam.position.clone(), a0: this.ctl.target.clone(), p1: this.fit(q), a1: at, q };
    const sc = this.sun.shadow.camera, big = v === 'car' || v === 'tail' || v === 'lift' || cb, d = big ? 27 : u.max ? 18 : 9; Object.assign(sc, { left: -d, right: d, top: d, bottom: -d, near: 2, far: 75 }); sc.updateProjectionMatrix();
    this.sun.target.position.set(0, 0, big ? -12 : 0); this.sun.position.set(big ? 9 : 5, 27, big ? 6 : 12); this.lamp.intensity = v === 'bay' ? 170 : bench ? 110 : 0; this.trouble.intensity = v === 'lift' ? 60 : 0;
  }
  hover(o) {
    if (this.hot === o) return; if (this.hot) this.hot.forEach(([m, mt]) => m.material = mt); this.hot = null; this.hotId = o; if (!o) return;
    this.hot = []; this.scene.traverseVisible(m => { if (m.isMesh && m.userData.info === o && m.material.emissive) { const c = m.material.clone(); c.emissive.set(0xf2a541); c.emissiveIntensity = .28; this.hot.push([m, m.material]); m.material = c; } });
  }
  pick(x, y) {
    const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), this.cam);
    for (const h of this.ray.intersectObjects([this.car.group, this.engine.group, this.box?.group.parent === this.scene ? this.box.group : null].filter(Boolean).filter(g => g.visible), true)) { let o = h.object, vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; if (!vis || o.material === M.ghost) continue; return o.userData.info || null; } return null;
  }
  highlight(id) { if (id === this.hotId) return; this.hover(null); this.hover(id); }
  project(p) { const v = p.isVector3 ? p.clone() : p.getWorldPosition(V(0, 0, 0)); v.project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, ok: v.z < 1 }; }
  resize() {
    const p = this.canvas.parentElement; const w = p.clientWidth, h = p.clientHeight; if (!w || !h) return; this.w = w; this.h = h;
    this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.offset();
  }
  // al banco sposta il pezzo a destra, per lasciare spazio all'elenco di smontaggio
  offset() { const big = this.w > 820, x = big && this.view === 'bench' ? 130 : 0, y = big ? this.view === 'cabin' ? 90 : 55 : 0; big ? this.cam.setViewOffset(this.w, this.h, -x, y, this.w, this.h) : this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); }
  // toglie ciò che sta fra l'occhio e il pezzo: carrello, colonne, carter smontati
  unveil() {
    const c = this.cam.position, t = this.ctl.target, dx = t.x - c.x, dz = t.z - c.z, L2 = dx * dx + dz * dz || 1;
    for (const [g, p, rad] of this.shop.userData.obst) { const k = ((p.x - c.x) * dx + (p.z - c.z) * dz) / L2, q = Math.max(0, Math.min(1, k)), d = Math.hypot(c.x + dx * q - p.x, c.z + dz * q - p.z); g.visible = this.view === 'bench' ? k > 1.1 && d > rad * .4 : d > rad; }
    const u = this.unit; if (this.view !== 'bench' || !u.mv) return; let back = false;
    for (const m of u.mv) { const a = u.amt[m.id] ?? 0, big = ['case', 'wheel', 'drum'].includes(m.id), front = big && a > .3 && c.clone().sub(t).setY(0).normalize().dot(m.v.clone().setY(0).normalize()) > .1; if (u.off.has(m.id) && (front || this.hideOff && a > .9)) { m.g.visible = false; m.veil = true; } else if (m.veil) { m.g.visible = true; m.veil = false; back = true; } } if (back) u.set({});
  }
  // comandi che si muovono nell'abitacolo
  inside(m, dt) {
    const I = this.car.cabinIn, e = (o, k, v) => o.rotation[k] += (v - o.rotation[k]) * Math.min(1, dt * 9), g = m.kind === 'manual' ? m.gear : 0; I.sw.rotation.z = m.wheelA !== undefined ? -m.wheelA * Math.PI / 180 : -(m.pull || 0) * .25;
    I.pedals.forEach((p, i) => e(p, 'x', -.24 * ([m.clutchPedal, m.ped ?? (m.brake ? 1 : 0), m.throttle][i] || 0))); e(I.hand, 'x', m.hand ? -.5 : -.04);
    e(I.lever, 'x', g ? g % 2 ? .24 : -.24 : m.sel === 'D' ? -.22 : m.sel === 'P' ? .22 : 0); e(I.lever, 'z', g ? (1.5 - Math.ceil(g / 2) + .5) * .2 : 0); if (m.blow !== undefined) { e(I.knobs[0], 'z', (m.hot - .5) * 4.4); e(I.knobs[1], 'z', (m.blow / 4 - .5) * 4.4); }
  }
  update(sim, dt, fault) {
    if (this.canvas.parentElement.clientWidth !== this.w || this.canvas.parentElement.clientHeight !== this.h) this.resize();
    if (this.fly) { const f = this.fly; f.t = Math.min(1, f.t + dt / 1.5); const k = f.t * f.t * (3 - 2 * f.t); this.cam.position.lerpVectors(f.p0, f.p1, k); this.cam.position.y += Math.sin(k * Math.PI) * 1.5; this.ctl.target.lerpVectors(f.a0, f.a1, k); if (f.t === 1) { this.ctl.minDistance = f.q.min; this.ctl.maxDistance = f.q.max; this.fly = null; } }
    this.hoodA += ((this.view === 'bay' ? 1 : 0) - this.hoodA) * (1 - Math.exp(-dt * 2.6)); const c = this.car; c.hood.rotation.x = -this.hoodA * 1.12;
    c.prop.visible = this.hoodA > .9; if (c.prop.visible) { c.hood.updateMatrixWorld(); const to = c.hood.localToWorld(V(-5.6, -.35, 6.4)).sub(c.prop.position); c.rod.scale.y = to.length(); c.prop.quaternion.setFromUnitVectors(V(0, 1, 0), to.normalize()); }
    this.angle += sim.rpm * 6 * dt / SLOW; if (this.engine.group.visible) this.engine.update(this.angle, dt, fault.sim.phaseOffsetDeg || 0, sim.vib);
    if (this.box?.group.visible) this.box.update(sim, dt, SLOW); const all = this.mod === 'brakes' || this.mod === 'susp'; if (sim.v !== undefined && this.car.group.visible) for (const [w, s, a] of this.car.wheels) if (a > -5 || all) w.rotation.x += s * sim.v / .31 * dt / 3;
    // ponte sollevatore e movimento della scocca sulle sospensioni
    this.carY += ((this.view === 'lift' ? 14.5 : 0) - this.carY) * (1 - Math.exp(-dt * 2.4)); const by = this.mod === 'susp' && this.view !== 'lift' ? sim.bodyY || 0 : 0, wy = this.mod === 'susp' ? sim.wheelY || 0 : 0; c.group.position.y = this.carY + by; this.engine.group.position.y += this.view === 'bench' ? 0 : this.carY + by; this.shop.userData.arms.position.y = this.carY + .75; this.shop.userData.arms.visible = this.carY > .1;
    if (this.mod === 'susp') { this.car.wheels.forEach(([w]) => w.parent.position.y = -.35 + wy); for (const k of ['susL', 'susR']) this.under.userData[k].setSimple(wy); } else if (this.wasSusp) this.car.wheels.forEach(([w]) => w.parent.position.y = -.35); this.wasSusp = this.mod === 'susp'; this.under.visible = this.exh.line.visible = this.carY > .3 || this.view === 'tail' || this.view === 'lift';
    if (this.view === 'cabin') this.inside(sim, dt); this.unveil();
    this.fanA += ((sim.fan ? 14 : 0) - this.fanA) * dt * 1.2; c.fan.rotation.z += this.fanA * dt;
    const run = sim.rpm > 100, col = { blue: 0x7f9fd0, white: 0xffffff, black: 0x17181a }[fault.smoke];
    this.puff(this.smoke, run && c.group.visible, col ?? 0xcfd4d8, c.tail.clone().setY(c.tail.y + this.carY), V(0, .5, -2.2 - sim.throttle * 4), .75, dt, fault.smoke ? (fault.smoke === 'blue' ? .34 + sim.throttle * .3 : .5) : .05);
    this.puff(this.steam, this.mod === 'fluids' ? sim.boil && this.view === 'bench' : sim.T > 116 && this.view === 'bay', 0xffffff, this.mod === 'fluids' ? V(1.15, 3.9, 0) : V(-4.4, 3.8, 3), V(0, 3, 0), .9, dt, .3);
    this.ctl.update(); if (this.cam.position.y < GROUND + .7) this.cam.position.y = GROUND + .7; this.r.render(this.scene, this.cam);
    // se il computer è lento riduce la risoluzione
    this.acc = (this.acc || 0) + dt; this.fr = (this.fr || 0) + 1; if (this.acc > 3) { const fps = this.fr / this.acc; if (fps < 24 && this.ratio > .75) { this.ratio = Math.max(.7, this.ratio * .8); this.resize(); } this.acc = this.fr = 0; }
  }
}
