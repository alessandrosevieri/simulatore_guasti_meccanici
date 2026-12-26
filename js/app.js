import { faults as engFaults, decoys, partInfo as engParts } from './faults.js';
import { LAYOUTS } from './engine3d.js';
import { available, makeCase } from './cases.js';
import { EngineSim, TIME_ACCEL } from './sim.js';
import { BOXES } from './gearbox3d.js';
import { GearSim } from './gearsim.js';
import { gearFaults, gearDecoys, makeGearCase, gearPartInfo } from './gearfaults.js';
import { BRAKES, SUSP } from './chassis3d.js';
import { BrakeSim, SuspSim, ExhaustSim } from './chassissim.js';
import { brakeFaults, suspFaults, exFaults, makeChassisCase, chassisNames, chassisTools, chassisRefs, chassisDecoys, chassisParts } from './chassisfaults.js';
import { CABIN } from './cabin3d.js';
import { CabinSim } from './cabinsim.js';
import { cabinFaults, makeCabinCase, cabinNames, cabinTools, cabinRefs, cabinDecoys, cabinParts } from './cabinfaults.js';
import { FLUIDS } from './fluids3d.js';
import { CoolSim, OilSim } from './fluidsim.js';
import { fluidFaults, feedFaults, elecFaults, hvFaults, emisFaults, transFaults, netFaults, careFaults, makeFluidCase, fluidNames, fluidTools, fluidRefs, fluidDecoys, fluidParts } from './fluidfaults.js';
import { BrakeCircSim, ClutchSim, GRIP } from './hydrasim.js';
import { HYDRA_BENCH } from './hydrafaults.js';
import { FEED } from './feed3d.js';
import { InjSim, BoostSim, CYCLE } from './feedsim.js';
import { FEED_BENCH } from './feedfaults.js';
import { StartSim, ChargeSim } from './elecsim.js';
import { ELEC, ELEC_BENCH } from './elecfaults.js';
import { EmisSim } from './emissim.js';
import { NetSim } from './netsim.js';
import { CareSim } from './caresim.js';
import { CARE, CARE_BENCH } from './carefaults.js';
import { NET, NET_BENCH } from './netfaults.js';
import { TransSim } from './transsim.js';
import { EMIS, EMIS_BENCH } from './emisfaults.js';
import { TRANS, TRANS_BENCH } from './transfaults.js';
import { HvSim } from './hvsim.js';
import { HV, HV_BENCH, SAFETY, BEFORE } from './hvfaults.js';
import { drawCluster } from './cluster.js';
import { quote, RATE, IVA } from './quotes.js';
import { initChallenge } from './challenge.js';
import { creaSegnalazioni, sigla, impronta } from './segnalazioni.js';
import { LEZ as SIGLE_LEZ, SIM as SIGLE_SIM } from './foglio.js';
import { creaLezioni } from './lezioni-ui.js';
import { initService } from './service.js';
import { Scene3D } from './scene3d.js';
import { Sound } from './sound.js';
import { Vector3 } from 'three';

const $ = id => document.getElementById(id), it = (v, d = 0) => v.toFixed(d).replace('.', ',');
const KEY = 'banco_v3';
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...this.get(), ...o })); } catch {} } };
const saved = store.get();
const S = { rate: saved.rate || RATE, slack: saved.slack ?? 1, mod: ['gear', 'brakes', 'susp', 'exhaust', 'cabin', 'fluids', 'feed', 'elec', 'hv', 'emis', 'trans', 'net', 'care'].includes(saved.mod) ? saved.mod : 'engine', ck: { brakes: 'disc', susp: 'mcp', cabin: 'clima', fluids: 'cool', feed: 'pfi', elec: 'start', hv: 'bev', emis: 'egr', trans: 'diff', net: 'luci', care: 'ign', ...saved.ck }, box: BOXES[saved.box] ? saved.box : 'manual', kind: LAYOUTS[saved.kind] ? saved.kind : 'i4', diesel: !!saved.diesel, mode: ['exam', 'full', 'lez'].includes(saved.mode) ? saved.mode : 'guided', solved: saved.solved || [], view: 'car', tool: null, reads: {}, scan: false, stab: 'dtc', cleared: 0, fixed: false, tries: 0, t0: Date.now(), over: false };
let scene, sim, fault; const sound = new Sound(), G = () => S.mod === 'gear', E = () => S.mod === 'engine', C = () => !G() && !E(), partInfo = {};
const CF = { brakes: brakeFaults, susp: suspFaults, exhaust: exFaults, cabin: cabinFaults, fluids: fluidFaults, feed: feedFaults, elec: elecFaults, hv: hvFaults, emis: emisFaults, trans: transFaults, net: netFaults, care: careFaults }, TL = { ...chassisTools, cabin: cabinTools, fluids: fluidTools, feed: fluidTools, elec: fluidTools, hv: fluidTools, emis: fluidTools, trans: fluidTools, net: fluidTools, care: fluidTools }, RL = { ...chassisRefs, cabin: cabinRefs, fluids: fluidRefs, feed: fluidRefs, elec: fluidRefs, hv: fluidRefs, emis: fluidRefs, trans: fluidRefs, net: fluidRefs, care: fluidRefs }, DL = { ...chassisDecoys, cabin: cabinDecoys, fluids: fluidDecoys, feed: fluidDecoys, elec: fluidDecoys, hv: fluidDecoys, emis: fluidDecoys, trans: fluidDecoys, net: fluidDecoys, care: fluidDecoys }, PRE = { engine: '', gear: 'C', brakes: 'F', susp: 'S', exhaust: 'X', cabin: 'A', fluids: 'L', feed: 'I', elec: 'E', hv: 'H', emis: 'G', trans: 'T', net: 'R', care: 'M' }, KINDS = { gear: BOXES, brakes: BRAKES, susp: SUSP, cabin: CABIN, fluids: FLUIDS, feed: FEED, elec: ELEC, hv: HV, emis: EMIS, trans: TRANS, net: NET, care: CARE };
const HM = () => S.mod === 'hv', EM = () => S.mod === 'emis', TR = () => S.mod === 'trans', NT = () => S.mod === 'net', nt = k => NT() && S.ck.net === k, CR = () => S.mod === 'care', cr = k => CR() && S.ck.care === k, QU = () => cab('porta') || NT() || cr('tagl'), AWD = () => TR() && S.ck.trans === 'awd', FE = () => S.mod === 'feed', INJ = () => FE() && ['pfi', 'gdi', 'cr'].includes(S.ck.feed), EL = () => S.mod === 'elec', ES = () => EL() && S.ck.elec === 'start', FL = () => S.mod === 'fluids' || FE() || EL() || HM() || EM() || TR() || NT() || CR(), FB = () => S.mod === 'fluids' && S.ck.fluids === 'brake', FC = () => S.mod === 'fluids' && S.ck.fluids === 'clutch', BR = () => S.mod === 'brakes' || FB() || HM(), CL = () => G() && S.box === 'manual' || FC(), XE = () => E() || S.mod === 'exhaust' || FL(), CAB = () => S.mod === 'cabin', cab = k => CAB() && S.ck.cabin === k;
const kindOf = () => G() ? S.box : S.mod === 'exhaust' ? (S.diesel ? 'd' : 'b') : S.ck[S.mod], pick2 = o => [...(o[kindOf()] || []), ...(o.common || [])];
const list = () => C() ? CF[S.mod].filter(f => f.kinds.includes(kindOf())) : G() ? gearFaults.filter(f => f.kinds.includes(S.box)) : available(S.diesel), allFaults = () => C() ? CF[S.mod] : G() ? gearFaults : engFaults;

const ENGINE_TOOLS = [
  { id: 'spessimetro', name: 'Spessimetro', use: 'Gioco valvole', re: /^valve/ },
  { id: 'compressimetro', name: 'Compressimetro', use: 'Compressione nei cilindri', re: /^sparkplug/ },
  { id: 'manometro', name: 'Manometro olio', use: 'Pressione olio al minimo, a motore caldo', re: /^oil/ },
  { id: 'comparatore', name: 'Comparatore', use: 'Planarità testata, gioco assiale albero', re: /^(head|crank)/ }
];
const GT = { cal: re => ({ id: 'calibro', name: 'Calibro', use: 'Spessori e corse', re }), spe: (re, use) => ({ id: 'spessimetro', name: 'Spessimetro', use, re }), com: (re, use) => ({ id: 'comparatore', name: 'Comparatore', use, re }), man: { id: 'manometro', name: 'Manometro', use: 'Pressione olio cambio, nel vano motore', re: /^press/ }, vis: { id: 'visiva', name: 'Ispezione visiva', use: 'Olio, denti e superfici', re: /^(oil|teeth|cone|belt)/ } };
const GEAR_TOOLS = {
  manual: [GT.cal(/^(disc|travel)/), GT.spe(/^(sync|fork)/, 'Gioco sincronizzatori e forcelle'), GT.com(/^bear/, 'Gioco radiale del cuscinetto'), GT.vis],
  dct: [GT.spe(/^(pack|fork)/, 'Gioco pacchi frizione e forcelle'), GT.com(/^bear/, 'Gioco radiale del cuscinetto'), GT.man, GT.vis],
  auto: [GT.spe(/^pack/, 'Gioco dei pacchi A, B, C, D, E'), GT.cal(/^tcc/), GT.man, GT.vis], cvt: [GT.man, GT.vis]
};
const TOOLS = () => C() ? pick2(TL[S.mod]) : G() ? GEAR_TOOLS[S.box] : ENGINE_TOOLS;
const NAMES = { 'oil-pressure': 'Pressione olio', 'head-flatness': 'Planarità testata', 'crank-axial': 'Gioco assiale albero', disc: 'Spessore disco frizione', travel: 'Corsa reggispinta', fork: 'Gioco forcella', bear: 'Gioco cuscinetto primario', teeth: 'Denti degli ingranaggi', oil: 'Olio del cambio', press: 'Pressione olio cambio', tcc: 'Attrito frizione di blocco', cone: 'Coni delle pulegge', belt: 'Cinghia metallica', 'pack-1': 'Gioco pacco K1', 'pack-2': 'Gioco pacco K2' };
const pname = p => FL() ? fluidNames[p] : CAB() ? cabinNames[p] : C() ? chassisNames[p] : NAMES[p] || (p.startsWith('sync') ? 'Sincronizzatore ' + p.slice(-1) + 'ª' : p.startsWith('pack') ? 'Gioco pacco ' + p.slice(-1) : (p[0] === 'v' ? 'Gioco valvole cil. ' : 'Compressione cil. ') + p.split('-')[1]);

/* ---------- caso ---------- */
const build = f => FL() ? makeFluidCase(f, kindOf()) : CAB() ? makeCabinCase(f, kindOf()) : C() ? makeChassisCase(S.mod, f, kindOf()) : G() ? makeGearCase(f, S.box, S.diesel) : makeCase(f, S.kind, S.diesel);
const newSim = c => CR() ? new CareSim(c, kindOf()) : NT() ? new NetSim(c, kindOf()) : EM() ? new EmisSim(c, kindOf()) : TR() ? new TransSim(c, kindOf()) : HM() ? new HvSim(c, kindOf()) : EL() ? new (ES() ? StartSim : ChargeSim)(c) : FE() ? new (INJ() ? InjSim : BoostSim)(c, kindOf()) : FL() ? new ({ cool: CoolSim, oil: OilSim, brake: BrakeCircSim, clutch: ClutchSim }[kindOf()])(c) : CAB() ? new CabinSim(c, kindOf()) : S.mod === 'brakes' ? new BrakeSim(c) : S.mod === 'susp' ? new SuspSim(c) : S.mod === 'exhaust' ? new ExhaustSim(c, S.diesel) : G() ? new GearSim(c, S.box, S.diesel) : new EngineSim(c);
const dies = () => EM() ? true : FE() ? ['cr', 'vgt'].includes(kindOf()) : HM() ? false : S.diesel, BEV = () => HM() && kindOf() === 'bev';   // il motore disegnato segue il sistema scelto
let lez = null; const LEZ = () => S.mode === 'lez' && !S.play; let svc = null; const FULL = () => S.mode === 'full' && !S.play;
function newCase(id, ready) {                  // ready: caso già preparato dal computer del docente, senza la soluzione
  if (ready) fault = ready; else { const l = list(); let f = l.find(x => x.id === id); if (!f) { const p = l.filter(x => x.id !== fault?.id); f = p[Math.floor(Math.random() * p.length)]; } fault = build(f); }
  sim = newSim(fault);
  Object.assign(S, { reads: {}, scan: false, stab: 'dtc', cleared: 0, tries: 0, t0: Date.now(), over: false, hist: {}, queue: [], ev: false, hadBrake: false, triedReady: false, safe: new Set(), safeErr: 0, safeT: 0, ord: SAFETY.map(x => x.id).sort(() => Math.random() - .5) });
  scene.setEngine(HM() ? 'i4' : S.kind, dies()); scene.setUnit(S.mod, kindOf()); scene.setPower(HM() ? kindOf() : null); asst = null; for (const k in partInfo) delete partInfo[k]; Object.assign(partInfo, cabinParts, fluidParts, engParts, chassisParts, G() ? gearPartInfo : {}, BEV() ? { cluster: ['Quadro strumenti', 'Potenza, tachimetro, carica della batteria e spie. Il contagiri non serve.'] } : {}); scene.unit.set({ section: false });
  $('caseText').textContent = fault.caseText; document.querySelector('.job-h b').textContent = LEZ() ? 'Lezione' : 'Segnalazione del cliente'; $('engTag').textContent = KINDS[S.mod] ? KINDS[S.mod][kindOf()] : `${LAYOUTS[S.kind].name}, ${S.diesel ? 'diesel' : 'benzina'}`;
  $('fb').hidden = $('instr').hidden = true; $('diag').value = ''; $('thr').value = 0; $('clu').value = CAB() ? 50 : 0; $('confirm').disabled = $('diag').disabled = false; $('report').hidden = true; hint(); drawTools(); drawSafe(); drawShift(); selectTool(null); setView(FL() ? 'bench' : 'car'); drawReads(); drawScan(); drawRefs(); drawIgn(); marks(); $('tabSvc').hidden = !FULL(); svc?.reset(); if (!FULL() && !$('t-svc').hidden) openTab('tools');
}
function fillCases() {
  const l = list(), al = allFaults(); $('caseSel').innerHTML = '<option value="">A sorpresa</option>' + l.map(f => `<option value="${f.id}">${PRE[S.mod]}${al.indexOf(f) + 1}. ${f.label}</option>`).join('');
  const all = [...l.map(f => [f.id, f.label]), ...(C() ? (CAB() || FL() ? DL[S.mod][kindOf()] : DL[S.mod]) : G() ? gearDecoys[S.box] : decoys.map(f => [f.id, f.label]))].sort((a, b) => a[1].localeCompare(b[1], 'it')); $('diag').innerHTML = '<option value="">Scegli una causa</option>' + all.map(([i, t]) => `<option value="${i}">${t}</option>`).join('');
  const K = KINDS[S.mod]; $('boxRow').hidden = !K; if (K) { $('box').innerHTML = Object.entries(K).map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); $('box').value = kindOf(); $('boxLab').textContent = { gear: 'Tipo di cambio', brakes: 'Tipo di freno', susp: 'Tipo di sospensione', cabin: 'Impianto', fluids: 'Circuito', feed: 'Impianto', elec: 'Circuito', hv: 'Veicolo', emis: 'Impianto', trans: 'Tipo', net: 'Impianto', care: 'Lavoro' }[S.mod]; }
  document.querySelector('#views [data-v=bench]').textContent = { engine: 'Motore al banco', gear: 'Cambio al banco', brakes: 'Freno al banco', susp: 'Sospensione al banco', exhaust: 'Scarico al banco', cabin: { clima: 'Gruppo clima al banco', porta: 'Porta al banco', sterzo: 'Sterzo al banco' }[S.ck.cabin], fluids: 'Circuito al banco', feed: 'Impianto al banco', elec: 'Impianto al banco', hv: 'Impianto al banco', emis: 'Impianto al banco', trans: 'Trasmissione al banco', net: 'Impianto al banco', care: { ign: 'Accensione al banco', align: 'Banco assetto', tagl: 'Banco tagliando' }[S.ck.care] }[S.mod]; document.querySelector('#views [data-v=tail]').hidden = !E() && S.mod !== 'exhaust'; document.querySelector('#views [data-v=bay]').hidden = S.mod === 'susp' || S.mod === 'exhaust'; $('kindRow').hidden = C(); $('fuelRow').hidden = S.mod === 'brakes' || S.mod === 'susp' || CAB() || FL(); drawDots();
}

/* ---------- messaggi ---------- */
let hintT; function hint(msg, label, fn) { const h = $('hint'), b = h.querySelector('button'); clearTimeout(hintT); if (!msg) { h.hidden = true; return; } h.hidden = false; h.firstElementChild.textContent = msg; b.hidden = !label; if (label) { b.textContent = label; b.onclick = () => { hint(); fn(); }; } hintT = setTimeout(() => hint(), label ? 25000 : 6000); }

/* ---------- viste e smontaggio ---------- */
function setView(v) {
  S.view = v; scene.setView(v); if (still()) { if (!G()) sim.kmh = 0; else { sim.v = 0; asst = null; sim.gear = 0; sim.sel = S.box === 'manual' ? 'N' : 'P'; } } document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $('info').hidden = true; parts(); marks();
}
// smontaggio: ogni pezzo si può togliere solo dopo quelli che lo coprono
const U = () => scene.unit, step = id => U().parts.find(p => p.id === id);
const need = id => step(id).deps.filter(d => !U().off.has(d)), blockers = id => U().parts.filter(p => p.deps.includes(id) && U().off.has(p.id)).map(p => p.id);
function chain(id, out = []) { for (const d of step(id).deps) if (!U().off.has(d)) chain(d, out); if (!U().off.has(id) && !out.includes(id)) out.push(id); return out; }
function chainBack(id, out = []) { for (const d of blockers(id)) chainBack(d, out); if (U().off.has(id) && !out.includes(id)) out.push(id); return out; }
function parts() {
  const bench = S.view === 'bench', c = $('bayCover'), box = $('strip'); c.hidden = S.view !== 'bay' || !E(); c.textContent = scene.engine.off.has('cover') ? 'Rimonta copritestata' : 'Smonta copritestata';
  box.hidden = !bench; if (!bench) return; const u = U(); $('sec').textContent = TR() ? (u.st.section ? 'Vedi dentro' : 'Aspetto reale') : FL() ? (u.st.section ? (EL() || HM() || nt('luci') ? 'Vedi la corrente' : NT() || CR() ? 'Vedi dentro' : FE() || EM() ? 'Vedi il flusso' : 'Vedi il liquido') : EL() || HM() || NT() || CR() ? 'Aspetto reale' : 'Tubi reali') : u.st.section ? 'Richiudi' : 'Seziona'; $('sec').setAttribute('aria-pressed', u.st.section); $('sec').hidden = S.mod === 'brakes' || S.mod === 'susp' || cab('porta'); $('hideOff').hidden = !u.off.size; $('hideOff').setAttribute('aria-pressed', !!scene.hideOff);
  $('steps').innerHTML = u.parts.map(p => { const off = u.off.has(p.id), w = off ? [] : need(p.id); return `<li><button data-id="${p.id}" class="${off ? 'off' : w.length ? 'wait' : ''}" aria-pressed="${off}">${p.name}</button></li>`; }).join('');
}
/* messa in sicurezza dell'alta tensione: i passaggi vanno fatti nell'ordine giusto */
const isSafe = () => SAFETY.every(x => S.safe.has(x.id)), sname = id => SAFETY.find(x => x.id === id).name.toLowerCase();
function drawSafe() {
  const b = $('hvBox'); b.hidden = !HM(); if (!HM()) return; const n = [...S.safe]; $('hvState').textContent = isSafe() ? 'Impianto in sicurezza: puoi smontare e misurare.' : n.length ? `${n.length} passaggi su ${SAFETY.length}` : 'Alta tensione attiva: non toccare i cavi arancioni.'; b.classList.toggle('safe', isSafe());
  $('hvSteps').innerHTML = [...n, ...S.ord.filter(i => !S.safe.has(i))].map(i => `<button data-h="${i}"${S.safe.has(i) ? ' class="off" disabled' : S.safeT ? ' disabled' : ''}>${S.safe.has(i) ? n.indexOf(i) + 1 + '. ' : ''}${SAFETY.find(x => x.id === i).name}</button>`).join(''); $('hvBack').hidden = !n.length;
}
function safeStep(id) {
  const miss = BEFORE[id].filter(x => !S.safe.has(x)), st = SAFETY.find(x => x.id === id);
  if (miss.length) { S.safeErr++; return hint(id === 'zero' && S.safe.has('plug') ? `Troppo presto: ai condensatori ci sono ancora ${Math.round(sim.Vc)} V, abbastanza per uccidere. Prima: ${sname(miss[0])}.` : `Nella realtà sarebbe un errore grave. Prima: ${sname(miss[0])}. ${SAFETY.find(x => x.id === miss[0]).why}`); }
  if (id === 'block') { sim.kmh = 0; sim.charging = false; } if (id === 'key' && (sim.running || sim.pre)) ignition(false); if (id === 'aux') sim.auxOff = true; if (id === 'plug') sim.plug = true;
  if (id === 'wait') { S.safeT = 10; sim.waiting = true; hint('Dieci minuti, qui accelerati. Guarda la tensione dei condensatori che scende.'); return drawSafe(); }
  S.safe.add(id); if (id === 'zero') hint(`Tra + e -: 0 V. Tra + e massa: 0 V. Tra - e massa: 0 V.`); else if (id === 'test1' || id === 'test2') hint('Il tester legge 12,5 V sulla batteria di prova: funziona.'); else hint(st.why); drawSafe();
}
function safeTick(dt) { if (!HM() || !S.safeT) return; S.safeT = Math.max(0, S.safeT - dt); if (!S.safeT) { S.safe.add('wait'); sim.waiting = false; sim.Vc = 0; hint('Dieci minuti passati. Ora bisogna dimostrare che la tensione è zero.'); drawSafe(); } }
function restoreHv() { if (U().off.size) return hint('Prima rimonta tutti i pezzi.', 'Rimonta tutto', () => $('allOn').click()); S.safe.clear(); S.safeT = 0; sim.plug = sim.auxOff = false; hint('Impianto rimesso in servizio: service plug, 12 V e chiave al loro posto.'); drawSafe(); }
const needSafe = () => { if (isSafe()) return true; flash('hvBox'); document.querySelector('[data-t=tools]').click(); hint('Prima metti in sicurezza l\'alta tensione: i passaggi sono nel riquadro qui a destra.'); return false; };
function canWork(fn) { if (HM() && !needSafe()) return false; if (!sim.running && !sim.cranking && !(sim.rpm > 0)) { if (C() && sim.kmh !== undefined) sim.kmh = 0; return true; } hint(QU() ? 'Prima spegni il quadro.' : 'Prima spegni il motore.', 'Spegni', () => { ignition(false); setTimeout(fn, 1500); }); return false; }
function runQueue(ids, off) { S.queue = ids.map(i => [i, off]); }
let qT = 0; function queueTick(dt) { if (!S.queue?.length) return; qT -= dt; if (qT > 0) return; qT = .32; const [id, off] = S.queue.shift(); U().setOff(id, off); parts(); marks(); if (!S.queue.length || U().off.size === 2) scene.frame(); }
function togglePart(id) {
  if (S.queue?.length || !canWork(() => togglePart(id))) return; const u = U(), p = step(id);
  if (S.view === 'bay') { u.setOff(id, !u.off.has(id)); parts(); return marks(); }
  if (!u.off.has(id)) { const w = need(id); if (w.length) return hint(`Prima vanno tolti: ${w.map(x => step(x).name.toLowerCase()).join(', ')}.`, 'Smonta in ordine', () => runQueue(chain(id), true)); u.setOff(id, true); note(p); }
  else { const b = blockers(id); if (b.length) return hint(`Prima vanno rimontati: ${b.map(x => step(x).name.toLowerCase()).join(', ')}.`, 'Rimonta in ordine', () => runQueue(chainBack(id), false)); u.setOff(id, false); }
  parts(); marks(); if (u.off.size < 3) scene.frame();
}
function note(p) { $('info').hidden = false; $('info').firstElementChild.textContent = p.name; $('info').lastElementChild.textContent = p.note; }
function openUp(id) { if (S.view === 'bay') togglePart(id); else runQueue(chain(id), true); }
$('strip').onclick = e => { const b = e.target.closest('button'); if (!b) return; const u = U(); if (b.dataset.id) return togglePart(b.dataset.id); if (b.id === 'hideOff') { scene.hideOff = !scene.hideOff; return parts(); } if (b.id === 'sec') { u.set({ section: !u.st.section }); return parts(); } if (S.queue?.length || !canWork(() => b.click())) return; if (b.id === 'allOff') { const o = []; u.parts.forEach(p => chain(p.id, o)); runQueue(o, true); } if (b.id === 'allOn') { const o = []; u.parts.forEach(p => chainBack(p.id, o)); runQueue(o, false); } };

/* ---------- punti di misura e zone ---------- */
let markList = [];
function marks() {
  const box = $('marks'); box.innerHTML = ''; markList = []; if (!scene.engine) return;
  const add = (cls, txt, title, at, fn, dis) => { const b = document.createElement('button'); b.className = 'mark ' + cls; b.textContent = txt; b.title = title; b.setAttribute('aria-label', title); b.disabled = !!dis; if (fn) b.onclick = fn; if (dis) b.classList.add('off'); box.append(b); markList.push({ b, at, zone: cls.includes('zone') }); };
  if (S.view === 'car') {
    add('zone', 'Vano motore', 'Apri il cofano', new Vector3(0, 5, 1.5), () => setView('bay'));
    add('zone', 'Sotto l\'auto', 'Alza l\'auto sul ponte', new Vector3(8, -1.2, -13), () => setView('lift'));
    add('zone', 'Abitacolo', 'Siediti al posto guida', new Vector3(6, 8.4, -13), () => setView('cabin'));
  }
  const t = TOOLS().find(x => x.id === S.tool); if (!t) return;
  if (C()) { if (S.view !== t.view && !(t.view === 'lift' && S.view === 'bench')) return; for (const id of t.ids) { const o = CARP[id] ? scene.anchor(id, S.mod === 'susp' && S.ck.susp === 'rear' ? CARP[id].clone().setZ(CARP[id].z - 25.2) : CARP[id]) : U().pts[id]; if (o) add(S.reads[id] ? 'done' : '', '', pname(id), o, () => measure(id)); } return; }
  if (['car', 'tail', 'lift', 'cabin'].includes(S.view)) return;
  if (G() && S.view === 'bay') { if (t.id === 'manometro') add(S.reads.press ? 'done' : '', '', pname('press'), new Vector3(scene.engine.length / 2 + 1.6, .75, .3), () => measure('press')); return; }
  for (const [id, o] of Object.entries(U().pts)) if (t.re.test(id) && (S.view === 'bench' || !/^(head|crank)/.test(id))) { const n = /-.$/.test(id) ? id.slice(-1) : ''; add(S.reads[id] ? 'done' : '', n, pname(id), o, () => measure(id)); }
}
// punti sull'auto intera (coordinate della carrozzeria)
const CARP = Object.fromEntries(Object.entries({ 'roll-front': [8.9, -2.4, -1.4], 'roll-rear': [8.9, -2.4, -26.6], 'roll-hand': [7.6, 5.4, -15], eusama: [8.9, -2.6, -1.4], toe: [8.4, .4, 1.8], camber: [8.9, 1.9, -1.4], height: [8.7, 3.4, -1.4], tyre: [8.8, -.4, -4.4], fluid: [3.6, 5.2, -2.75], level: [3.2, 4.1, -2.4], vacuum: [2.9, 3.2, -2.7], pedal: [1.4, 4.9, -3.2], co: [5.5, -1.9, -33.3], hc: [5, -2.5, -33.4], lam: [4.5, -1.9, -33.3], opac: [5, -2.2, -33.4], flow: [-.75, 4.3, -9.2], tcold: [6, 5, -9.2], thot: [.75, 4.3, -9.2], press: [-3.4, 3.4, -2.3], pipes: [-1.6, 3.4, -2.6], effort: [3.5, 6.1, -11.4], play: [5.2, 4.6, -11.2] }).map(([k, v]) => [k, new Vector3(...v)]));
const NEED = { pad: 'caliper', slide: 'caliper', disc: 'wheel', runout: 'wheel', abs: 'wheel', hose: 'wheel', shoe: 'drum', drum: 'drum', cyl: 'drum', adj: 'drum', ball: 'wheel', wbear: 'wheel', tie: 'wheel', bush: 'wheel', damper: 'wheel', springv: 'wheel', linkv: 'wheel', boot: 'wheel' }, KEEP = { runout: 'disc', wbear: 'hub', ball: 'arm' };
function flash(id) { const e = $(id); e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); setTimeout(() => e.classList.remove('flash'), 5000); }
const CNEED = { filter: 'filter', res: 'resistor', flap: 'shell', evapv: 'shell', amp: 'trim', volt: 'trim', cable: 'trim', guide: 'trim', rod: 'trim' }, CKEEP = { flap: 'flap', evapv: 'evap', amp: 'motor', volt: 'motor', cable: 'reg', rod: 'lock', ujoint: 'joint', rackp: 'rack', rboot: 'boots' };
function setClima(blow, hot, ac) { sim.blow = blow; sim.ac = ac; if (hot !== null) { sim.hot = hot; $('clu').value = hot * 100; } }
function cabinCheck(id) {
  const n = CNEED[id], k = CKEEP[id], off = U().off, start = why => hint(why, cab('porta') ? 'Accendi quadro' : 'Avvia motore', () => ignition(true));
  if (['flow', 'tcold', 'thot', 'press', 'pipes'].includes(id)) {
    if (!sim.running) return start('Questa misura si fa a motore acceso.'), false; if (id === 'pipes') return true;
    if (sim.blow < 4) return flash('sel'), hint('Porta la ventola al massimo: tasto 4, nella barra in basso.', 'Ventola al massimo', () => sim.blow = 4), false; if (id === 'flow') return true;
    if (id !== 'thot' && !sim.ac) return flash('brk'), hint('Il climatizzatore è spento: premi "Clima A/C", nella barra in basso.', 'Accendi il clima', () => sim.ac = true), false; if (id === 'press') return sim.t - (S.acT ?? (S.acT = sim.t)) > 3 || (hint('Aspetta qualche secondo che le pressioni si stabilizzino.'), false);
    const cold = id === 'tcold'; if (cold ? sim.hot > .05 : sim.hot < .95 || sim.ac) return flash(cold ? 'tCold' : 'tHot'), hint(cold ? 'Porta la temperatura al minimo: tasto "Freddo", nella barra in basso.' : 'Porta la temperatura al massimo: tasto "Caldo" nella barra in basso, con il clima spento.', cold ? 'Tutto freddo' : 'Tutto caldo', () => setClima(4, cold ? 0 : 1, cold)), false;
    if (!sim.still) return hint('Aspetta che la temperatura dell\'aria si stabilizzi.'), false; return true;
  }
  if (n && !off.has(n) || k && off.has(k)) { const un = n && !off.has(n), p = un ? n : k; hint(`${un ? 'Prima va smontato' : 'Per questo controllo serve montato'}: ${step(p).name.toLowerCase()}.`, un ? 'Smonta' : 'Rimonta', () => canWork(() => runQueue(un ? chain(p) : chainBack(p), un)) && runQueue(un ? chain(p) : chainBack(p), un)); return false; }
  if (id === 'amp' || id === 'volt') { if (!sim.running) return start('Serve corrente: accendi il quadro, il pannello può restare smontato.'), false; sim.cmd = sim.win > .5 ? -1 : 1; }
  if (id === 'effort') { if (!sim.running) return start('Lo sforzo si misura a motore acceso, con il servosterzo attivo.'), false; sim.sweep = 3; } if (id === 'play') sim.sweep = 3; return true;
}
function hvCheck(id) {
  const off = U().off, m = HV_BENCH.mode[id];
  if (m === 'ready') { if (sim.running) return sim.runTime > 1.5 || (hint('Aspetta un secondo.'), false); if (off.size) return hint('Per questa misura l\'impianto deve essere montato.', 'Rimonta tutto', () => $('allOn').click()), false; if (S.safe.size) return hint('L\'auto è in fase di messa in sicurezza: per accenderla rimettila in servizio.', 'Rimetti in servizio', restoreHv), false; const s = fault.sim; if ((s.pre || s.lock || s.aux) && S.triedReady) return true; return hint('Questa misura si fa in READY.', 'Accendi', () => ignition(true)), false; }
  if (m === 'off') { if (sim.running) return hint('Prima spegni l\'auto.', 'Spegni', () => ignition(false)), false; return true; }
  if (!needSafe()) return false; const n = HV_BENCH.need[id], k = HV_BENCH.keep[id]; if (HV_BENCH.full.includes(id) && off.size) return hint('Per questa misura l\'impianto deve essere montato.', 'Rimonta tutto', () => $('allOn').click()), false;
  if (n && !off.has(n)) return hint(`Prima va smontato: ${step(n).name.toLowerCase()}.`, 'Smonta', () => runQueue(chain(n), true)), false; if (k && off.has(k)) return hint(`Per questo controllo serve montato: ${step(k).name.toLowerCase()}.`, 'Rimonta', () => runQueue(chainBack(k), false)), false; return true;
}
function benchCheck(id) {
  const B = CR() ? CARE_BENCH : NT() ? NET_BENCH : EM() ? EMIS_BENCH : TRANS_BENCH, off = U().off, m = B.mode[id], thr = v => { sim.throttle = v; $('thr').value = v * 100; }, whole = () => !off.size || (hint('Per questa misura l\'impianto deve essere montato.', 'Rimonta tutto', () => $('allOn').click()), false), live = m && m !== 'off' && m !== 'warm';
  if ((live || B.full.includes(id)) && !whole()) return false;
  if (cr('align') && id !== 'lpres' && B.full.includes(id) && !S.reads.lpres) return hint('Prima si controllano le pressioni: con una gomma sgonfia gli angoli non valgono.', 'Controlla le pressioni', () => measure('lpres')), false;
  if (live && CR()) {
    if (cr('ign') && fault.sim.crank && !sim.running && !sim.cranking) return hint('Il motore non parte: misura mentre gira il motorino.', 'Gira la chiave', () => ignition(true)), false; if (!sim.running && !sim.cranking) return hint(cr('ign') ? 'Questa misura si fa a motore acceso.' : cr('align') ? 'Si controlla guidando in rettilineo.' : 'Si legge a quadro acceso.', cr('ign') ? 'Avvia motore' : cr('align') ? 'Prova su strada' : 'Accendi quadro', () => ignition(true)), false;
    if (id === 'madv' && Math.abs(sim.rpm - 3000) > 250 && sim.running) return hint('L\'anticipo si legge a circa 3000 giri.', 'Portalo a 3000 giri', () => thr((3000 - sim.idle) / (sim.max - sim.idle))), false; if (sim.t - sim.tl < 1.2) return hint('Aspetta un attimo che il valore si stabilizzi.'), false; return true;
  }
  if (live && NT()) {
    if (!sim.running) return hint('Questa misura si fa a quadro acceso.', 'Accendi quadro', () => ignition(true)), false; const N = { drl: 'Luci diurne', low: 'Anabbaglianti', stop: 'Freno', turn: 'Freccia sinistra', front: 'Auto davanti' }[m];
    if (N && sim.set !== m) return flash('sel'), hint(`Per questa misura scegli il comando "${N}".`, N, () => sim.choose(m)), false; if (sim.ct >= 0) return hint('Prima chiudi la prova d\'urto.', 'Riporta tutto a posto', () => sim.choose('fermo')), false; if (sim.t - sim.tl < 1.5) return hint('Aspetta un attimo che il valore si stabilizzi.'), false; return true;
  }
  if (live) {
    if (!sim.running) return hint('Questa misura si fa a motore acceso.', 'Avvia motore', () => ignition(true)), false;
    if (EM()) { const w = { load: 2, mid: 1 }[m]; if (w !== undefined && sim.set !== w) return flash('sel'), hint(w === 2 ? 'Si misura a pieno carico.' : 'Si misura a medio carico.', w === 2 ? 'Pieno carico' : 'Medio carico', () => { sim.set = w; sim.tl = sim.t; }), false; if (id === 'jeff' && sim.Tscr < 200) return hint('Il catalizzatore è ancora freddo: l\'AdBlue funziona solo sopra circa 200 °C. Aspetta qualche secondo.'), false; if (sim.t - (sim.tl ??= sim.t) < 3) return hint('Aspetta qualche secondo che il valore si stabilizzi.'), false; return true; }
    if (sim.scen !== 'neve' || sim.throttle < .3) return flash('sel'), hint('Si misura mentre il giunto lavora: scegli Neve e accelera.', 'Neve e gas', () => { sim.scen = 'neve'; thr(.5); }), false; return true;
  }
  if (m === 'warm') { if (sim.x > 150) return true; if (!whole()) return false; return hint('Prima fai una prova su strada: almeno 150 metri in rettilineo.', 'Fai la prova', () => { if (!sim.running) ignition(true); sim.scen = 'dritto'; thr(.6); }), false; }
  if (sim.running || sim.rpm > 0 || sim.kmh > .5) return hint(cr('align') ? 'Per questo controllo ferma l\'auto sul ponte.' : QU() ? 'Per questo controllo spegni il quadro.' : 'Per questo controllo ferma tutto e spegni il motore.', 'Spegni', () => ignition(false)), false; const n = B.need[id], k = B.keep[id];
  if (n && !off.has(n)) return hint(`Prima va smontato: ${step(n).name.toLowerCase()}.`, 'Smonta', () => runQueue(chain(n), true)), false; if (k && off.has(k)) return hint(`Per questo controllo serve montato: ${step(k).name.toLowerCase()}.`, 'Rimonta', () => runQueue(chainBack(k), false)), false; return true;
}
function elecCheck(id) {
  const off = U().off, m = ELEC_BENCH.mode[id], thr = v => { sim.throttle = v; $('thr').value = v * 100; };
  if ((m !== undefined || ELEC_BENCH.full.includes(id)) && off.size) return hint('Per questa misura l\'impianto deve essere montato.', 'Rimonta tutto', () => $('allOn').click()), false;
  if (m === 'crank') {
    if (sim.running) return hint('Questa misura si fa mentre gira il motorino: prima spegni il motore.', 'Spegni', () => ignition(false)), false;
    if (!sim.noInj || !sim.cranking) return flash('brk'), hint('Stacca l\'iniezione, così il motore non parte, e tieni girata la chiave mentre misuri.', 'Stacca e tieni la chiave', () => { sim.noInj = true; sim.slow = false; ignition(true); }), false; if (sim.ct < 1.2) return hint('Aspetta un secondo che la misura si stabilizzi.'), false; return true;
  }
  if (m !== undefined) {
    if (!sim.running) return hint('Questa misura si fa a motore acceso.', 'Avvia motore', () => ignition(true)), false; if (sim.load !== m) return flash('sel'), hint(m ? 'Accendi tutti gli utilizzatori.' : 'Spegni gli utilizzatori.', m ? 'Accendi tutto' : 'Spegni tutto', () => sim.load = m), false;
    if (Math.abs(sim.rpm - 2000) > 200) return hint('Porta il motore a circa 2000 giri.', 'Portalo a 2000 giri', () => thr((2000 - sim.idle) / (sim.max - sim.idle))), false; return true;
  }
  if (sim.running || sim.cranking || sim.rpm > 0) return hint('Per questo controllo spegni il motore.', 'Spegni', () => ignition(false)), false; const n = ELEC_BENCH.need[id], k = ELEC_BENCH.keep[id];
  if (n && !off.has(n)) return hint(`Prima va smontato: ${step(n).name.toLowerCase()}.`, 'Smonta', () => runQueue(chain(n), true)), false; if (k && off.has(k)) return hint(`Per questo controllo serve montato: ${step(k).name.toLowerCase()}.`, 'Rimonta', () => runQueue(chainBack(k), false)), false; return true;
}
function feedCheck(id) {
  const off = U().off, m = FEED_BENCH.mode[id], thr = v => { sim.throttle = v; $('thr').value = v * 100; };
  if ((m || FEED_BENCH.full.includes(id)) && off.size) return hint('Per questa misura l\'impianto deve essere montato.', 'Rimonta tutto', () => $('allOn').click()), false;
  if (m) {
    if (!sim.running) return hint('Questa misura si fa a motore acceso.', 'Avvia motore', () => ignition(true)), false; if (m === 'idle' && sim.rpm > sim.idle + 200) return hint('Rilascia l\'acceleratore: si misura al minimo.', 'Rilascia', () => thr(0)), false;
    if (m === 'load' && (sim.set !== 2500 || sim.throttle < .9)) return hint('Si misura a 2500 giri e pieno carico: scegli 2500 e premi tutto l\'acceleratore.', 'Portalo a pieno carico', () => { sim.set = 2500; thr(1); sim.tl = sim.t; }), false; if (m === 'load' && sim.t - (sim.tl ??= sim.t) < 4) return hint('Aspetta qualche secondo che la pressione si stabilizzi.'), false; return true;
  }
  if (sim.running || sim.rpm > 0) return hint('Per questo controllo spegni il motore.', 'Spegni', () => ignition(false)), false; const n = FEED_BENCH.need[id], k = FEED_BENCH.keep[id];
  if (n && !off.has(n)) return hint(`Prima va smontato: ${step(n).name.toLowerCase()}.`, 'Smonta', () => runQueue(chain(n), true)), false; if (k && off.has(k)) return hint(`Per questo controllo serve montato: ${step(k).name.toLowerCase()}.`, 'Rimonta', () => runQueue(chainBack(k), false)), false; return true;
}
function hydraCheck(id) {
  const off = U().off, press = ['hpm', 'hsink', 'hpc'].includes(id), prop = FB() ? 'pedal' : 'clutchPedal', foot = v => { sim[prop] = v; $('clu').value = v * 100; }, live = press || ['hres2', 'ntrav', 'npump'].includes(id);
  if (sim.kmh > .5) return hint('Prima ferma l\'auto.', 'Ferma', () => { sim.kmh = 0; sim.throttle = 0; $('thr').value = 0; if (sim.w) sim.w = [0, 0, 0, 0]; }), false;
  if (live) {
    if (off.size) return hint('Per questa prova il circuito deve essere montato.', 'Rimonta tutto', () => $('allOn').click()), false;
    if (press && sim.ped < .65) return flash('cluRow'), hint('Tieni premuto il pedale del freno: tasto S o cursore in basso.', 'Premi il freno', () => foot(.8)), false; if (id === 'ntrav' && sim.ped < .9) return flash('cluRow'), hint('Premi a fondo la frizione: tasto C o cursore in basso.', 'Premi la frizione', () => foot(1)), false;
    if (id === 'hres2' && (sim.ped > .05 || !S.hadBrake)) { if (sim.ped > .5) { S.hadBrake = true; return hint('Ora rilascia il pedale e misura di nuovo.', 'Rilascia', () => foot(0)), false; } return flash('cluRow'), hint('Prima premi il freno, poi rilascialo.', 'Premi il freno', () => { foot(.8); S.hadBrake = true; }), false; } return true;
  }
  if (sim.running || sim.rpm > 0) return hint('Per questo controllo spegni il motore.', 'Spegni', () => ignition(false)), false; const n = HYDRA_BENCH.need[id], k = HYDRA_BENCH.keep[id];
  if (n && !off.has(n)) return hint(`Prima va smontato: ${step(n).name.toLowerCase()}.`, 'Smonta', () => runQueue(chain(n), true)), false; if (k && off.has(k)) return hint(`Per questo controllo serve montato: ${step(k).name.toLowerCase()}.`, 'Rimonta', () => runQueue(chainBack(k), false)), false; return true;
}
function fluidCheck(id) {
  if (EM() || TR() || NT() || CR()) return benchCheck(id); if (HM()) return hvCheck(id); if (EL()) return elecCheck(id); if (FE()) return feedCheck(id); if (FB() || FC()) return hydraCheck(id);
  const off = U().off, cool = kindOf() === 'cool', need = { ostrain: 'pan', orelief: 'pan' }[id], full = () => { if (!off.size) return true; hint('Per questa misura il circuito deve essere montato.', 'Rimonta tutto', () => $('allOn').click()); return false; };
  const hot = ['ktin', 'klow', 'kheat', 'kcmd', 'opmin', 'op3', 'ophead'].includes(id);
  if (hot) {
    if (!full()) return false; if (!sim.running) return hint('Questa misura si fa a motore acceso.', 'Avvia motore', () => ignition(true)), false; if (sim.T < (cool ? 84 : 80)) return hint('Motore ancora freddo: aspetta che si scaldi.'), false;
    if (id === 'op3') { if (Math.abs(sim.rpm - 3000) > 250) return hint('Porta il motore a circa 3000 giri e tienilo fermo.', 'Portalo a 3000 giri', () => { sim.throttle = (3000 - sim.idle) / (sim.max - sim.idle); $('thr').value = sim.throttle * 100; }), false; } else if (id === 'opmin' && sim.rpm > sim.idle + 200) return hint('Rilascia l\'acceleratore: si misura al minimo.'), false; return true;
  }
  if (sim.rpm > 0) return hint('Per questo controllo spegni il motore.', 'Spegni', () => ignition(false)), false;
  if (['kcap', 'khold', 'klev', 'kfreez'].includes(id)) { if (sim.T > 50) return hint('Non aprire mai il circuito a caldo: il liquido in pressione ustiona. Aspetta che si raffreddi.', 'Aspetta', () => { sim.T = 30; sim.press = 0; }), false; return full(); }
  if (need && !off.has(need)) return hint(`Prima va smontato: ${step(need).name.toLowerCase()}.`, 'Smonta', () => runQueue(chain(need), true)), false; const keep = { kfan: 'fan', ksens: 'sensor', khose: 'hoses', obulb: 'bulb', ostrain: 'strain', orelief: 'relief', oemul: 'cooler' }[id]; if (keep && off.has(keep)) return hint(`Per questo controllo serve montato: ${step(keep).name.toLowerCase()}.`, 'Rimonta', () => runQueue(chainBack(keep), false)), false; return true;
}
function chassisCheck(id) {
  if (FL()) return fluidCheck(id);
  if (CAB()) return cabinCheck(id); if (id === 'fluid' || id === 'level') return true;
  const ex = S.mod === 'exhaust', vis = ['flex', 'muff', 'hang', 'shield', 'gasket'].includes(id);
  if (ex && !vis) {
    if (S.view === 'bench') { hint('Questa misura si fa con lo scarico montato sull\'auto.', 'Vai sotto l\'auto', () => setView('lift')); return false; }
    if (!sim.running) { hint('Questa misura si fa a motore acceso.', 'Avvia motore', () => ignition(true)); return false; }
    if (sim.T < 84) { hint('Motore ancora freddo: aspetta che la lancetta della temperatura arrivi a metà.'); return false; }
    if (id === 'back') { if (sim.rpm < 2300 || sim.rpm > 2750) { hint('Porta il motore a circa 2500 giri e tienilo fermo.', 'Portalo a 2500 giri', () => { sim.throttle = (2500 - sim.idle) / (sim.max - sim.idle); $('thr').value = sim.throttle * 100; }); return false; } }
    else if (sim.rpm > sim.idle + 250) { hint('Rilascia l\'acceleratore: si misura al minimo.'); return false; }
    return true;
  }
  if (id === 'vacuum') { if (!sim.running) hint('La depressione si misura a motore acceso.', 'Avvia motore', () => ignition(true)); return sim.running; }
  if (sim.rpm > 0 || sim.kmh > 1) { hint(ex ? 'Per questo controllo spegni il motore e aspetta che lo scarico si raffreddi.' : 'Prima ferma l\'auto e spegni il motore.', 'Ferma e spegni', () => { ignition(false); if (sim.kmh) sim.kmh = 0; }); return false; }
  const n = NEED[id], k = KEEP[id]; if (n && !U().off.has(n)) { hint(`Prima va smontato: ${step(n).name.toLowerCase()}.`, 'Smonta', () => runQueue(chain(n), true)); return false; } if (k && U().off.has(k)) { hint(`Per questa misura serve montato: ${step(k).name.toLowerCase()}.`, 'Rimonta', () => runQueue(chainBack(k), false)); return false; } return true;
}
function placeMarks() { for (const m of markList) { const p = scene.project(m.at); m.b.style.visibility = p.ok ? 'visible' : 'hidden'; m.b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)${m.zone ? ' translate(-50%,-50%)' : ''}`; } }

function selectTool(id) {
  S.tool = id; document.querySelectorAll('#tools button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); marks(); if (!id) return;
  if (C()) { const t = TOOLS().find(x => x.id === id); if (S.view !== t.view) setView(t.view); const n = t.view === 'bench' && Math.min(...t.ids.map(i => NEED[i] && !U().off.has(NEED[i]) ? 0 : 1)) === 0 && !U().off.has('wheel'); if (n) hint('Prima va tolta la ruota.', 'Togli la ruota', () => runQueue(chain('wheel'), true)); return; }
  if (G()) { const v = id === 'manometro' ? 'bay' : 'bench'; if (S.view !== v) setView(v); if (v === 'bench' && U().st.case && id !== 'visiva') hint('I pezzi da misurare sono dentro la scatola.', 'Togli la scatola', () => openUp('case')); return; }
  if (S.view !== 'bay' && S.view !== 'bench') setView(id === 'comparatore' ? 'bench' : 'bay');
  if (id === 'comparatore' && S.view !== 'bench') hint('Per usare il comparatore il motore va smontato e messo al banco.', 'Vai al banco', () => setView('bench'));
  else if (id === 'spessimetro' && scene.engine.st.cover) hint('Le valvole sono sotto il copritestata.', 'Smonta copritestata', () => openUp('cover'));
}
function measure(id) {
  if (svc && !svc.gate()) return;
  const e = U().st, k = id.split('-')[0], off = U().off;
  if (C()) { if (!chassisCheck(id)) return; } else if (G()) {
    if (k === 'press') { if (!sim.running) return hint('La pressione si misura a motore acceso.', 'Avvia motore', () => ignition(true)); if (sim.throttle > .02 || sim.rpm > 1100) return hint('Rilascia l\'acceleratore: si misura al minimo.'); }
    else { if (sim.rpm > 0) return hint('Per questa verifica il motore deve essere spento.', 'Spegni', () => ignition(false)); if (e.case && id !== 'oil') return hint('Prima va tolta la scatola del cambio.', 'Togli la scatola', () => openUp('case')); if (S.box === 'auto' && k === 'pack' && !off.has('valve')) return hint('Per misurare il gioco dei pacchi va tolto il corpo valvole.', 'Togli corpo valvole', () => openUp('valve')); }
  } else if (k === 'oil') {
    if (sim.rpm < 60) return hint('La pressione olio si misura a motore acceso.', 'Avvia motore', () => ignition(true));
    if (sim.rpm > sim.idle + 150) return hint('Rilascia l\'acceleratore: si misura al minimo.');
    if (sim.T < 80 && sim.runTime < 60) return hint('Motore ancora freddo: aspetta che la lancetta della temperatura arrivi a metà. A freddo la pressione è più alta.');
  } else {
    if (sim.rpm > 0) return hint('Per questa misura il motore deve essere spento.', 'Spegni', () => ignition(false));
    if (k === 'valve' && e.cover) return hint('Le valvole sono sotto il copritestata.', 'Smonta copritestata', () => openUp('cover'));
    if ((k === 'valve' || k === 'sparkplug') && (!e.head || off.has('cams') || off.has('valves') || off.has('plugs') && k === 'valve')) return hint('Per questa misura la testata deve essere montata e completa.', 'Rimonta', () => runQueue(['valves', 'head', 'cams', 'plugs'].reduce((o, x) => chainBack(x, o), []), false));
    if (id === 'head-flatness' && e.head) return hint('Per controllare il piano, la testata va staccata dal basamento.', 'Smonta in ordine', () => runQueue(chain('head'), true));
    if (id === 'crank-axial' && off.has('crank')) return hint('L\'albero motore deve essere montato.', 'Rimonta', () => runQueue(chainBack('crank'), false));
  }
  const r = fault.readings[id]; S.reads[id] = { ...r, id, wetDone: S.reads[id]?.wetDone }; showInstr(id, r.value); drawReads(); marks();
}

/* ---------- strumento in primo piano ---------- */
function dial(max, v, unit, red) {
  const A = f => (-220 + f * 260) * Math.PI / 180, P = (f, r) => [100 + Math.cos(A(f)) * r, 92 + Math.sin(A(f)) * r]; let g = '';
  for (let i = 0; i <= 20; i++) { const [a, b] = P(i / 20, 74), [c, d] = P(i / 20, i % 4 ? 68 : 62); g += `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${red && red(i / 20 * max) ? '#c62f22' : '#222'}" stroke-width="${i % 4 ? 1.2 : 2.4}"/>`; if (!(i % 4)) { const [x, y] = P(i / 20, 49); g += `<text x="${x}" y="${y + 4}" font-size="11" text-anchor="middle" fill="#222">${it(max * i / 20, max < 2 ? 1 : 0)}</text>`; } }
  const rot = -220 + Math.min(1, v / max) * 260 + 90;
  return `<svg viewBox="0 0 200 184"><circle cx="100" cy="92" r="88" fill="#8b9093"/><circle cx="100" cy="92" r="80" fill="#f5f4ee"/>${g}<text x="100" y="140" font-size="12" text-anchor="middle" fill="#444">${unit}</text><g transform="rotate(${rot} 100 92)"><path d="M98 100 L100 28 L102 100Z" fill="#c62f22"/></g><circle cx="100" cy="92" r="7" fill="#333"/></svg>`;
}
function showInstr(id, value, note) {
  const k = id.split('-')[0], v = CAB() && ['filter', 'res', 'flap', 'evapv', 'cable', 'guide', 'rod', 'ujoint', 'rboot'].includes(k) ? NaN : parseFloat(value.replace(',', '.')), b = $('instr'); let g; const good = S.reads[id]?.ok;
  const digi = C() && ['v12', 'vtinv', 'vtbat', 'viso', 'vpre', 'srest', 'scrank', 'samp', 'sgnd', 'scmd', 'sout', 'cnl', 'cload', 'cdrop', 'crip', 'cdark', 'flow', 'tcold', 'thot', 'pipes', 'amp', 'volt', 'play', 'effort', 'eusama', 'height', 'toe', 'camber', 'co', 'hc', 'lam', 'opac', 'tpre', 'tpost', 'fluid', 'roll'].includes(k);
  const digit = value => `<svg viewBox="0 0 200 92"><rect x="8" y="6" width="184" height="80" rx="10" fill="#3c4246"/><rect x="18" y="16" width="164" height="46" rx="4" fill="#c4d4bd"/><text x="100" y="47" text-anchor="middle" font-size="${value.length > 13 ? 15 : 21}" font-family="ui-monospace,Menlo,monospace" fill="#18211a">${value}</text><circle cx="40" cy="74" r="5" fill="#f29a2e"/><circle cx="60" cy="74" r="5" fill="#8d9599"/></svg>`; if (digi) g = digit(value);
  else if (C() && !isNaN(v) && ['pad', 'disc', 'shoe', 'drum'].includes(k)) { const w = Math.min(v, 21); g = `<svg viewBox="0 0 200 96"><rect x="10" y="22" width="180" height="17" fill="#c4c9cc"/><path d="M10 22h15v58l-7 6-8-10z" fill="#9aa1a5"/><path d="M${28 + w * 5} 14h58v32h-44v34l-7 6-7-10z" fill="#b1b7ba"/><rect x="${44 + w * 5}" y="17" width="40" height="17" fill="#d8e0cf"/><text x="${64 + w * 5}" y="30" font-size="12" text-anchor="middle" fill="#1b1b1b">${it(v, 1)}</text></svg>`; }
  else if (TR() && ['qlash', 'qpin', 'qprop'].includes(k)) g = dial(k === 'qprop' ? 2 : .5, v, 'mm'); else if (['qpres', 'jpres'].includes(k)) g = dial(k === 'qpres' ? 40 : 8, v, 'bar'); else if (FL() && ['ntrav', 'nfing'].includes(k) && !isNaN(v)) g = dial(10, v, 'mm'); else if (FE() && !isNaN(v) && !/^(Da|Cil)/.test(value) && ['tboost', 'tplay', 'fplow', 'fsuc'].includes(k)) g = dial(k === 'tplay' ? 1 : k === 'tboost' ? 2 : k === 'fsuc' ? 1 : 6, v, k === 'tplay' ? 'mm' : 'bar'); else if (FL() && /^op|^kcap/.test(k)) g = dial(k === 'kcap' ? 2 : 10, v, 'bar'); else if (FL() && !isNaN(v)) g = digit(value); else if (k === 'press' && CAB()) g = dial(3, parseFloat(value.replace(',', '.')), 'bar (bassa)'); else if (C() && !isNaN(v)) g = k === 'vacuum' ? dial(1, v, 'bar') : k === 'back' ? dial(50, v, 'kPa') : dial(k === 'ball' || k === 'tie' ? 2 : .5, v, 'mm');
  else if (isNaN(v)) g = `<svg viewBox="0 0 200 130"><circle cx="88" cy="60" r="50" fill="${id === 'oil' ? (S.box === 'auto' && good ? '#9c2a22' : good ? '#c98f35' : /Scuro/.test(value) ? '#2a1a10' : '#96682a') : '#8d959a'}" stroke="#c9ced1" stroke-width="7"/>${/Scaglie|Polvere/.test(value) ? [...Array(16)].map((_, i) => `<rect x="${58 + i * 37 % 58}" y="${32 + i * 23 % 54}" width="7" height="3" fill="${/ottone/.test(value) ? '#e8c65a' : '#e8ecee'}" transform="rotate(${i * 47} ${60 + i * 37 % 58} ${33 + i * 23 % 54})"/>`).join('') : id === 'oil' ? '' : good ? '<path d="M52 60H124M58 42H118M58 78H118" stroke="#b9c0c4" stroke-width="3"/>' : '<path d="M56 38L118 50M52 58L122 74M62 82L110 92M80 28L76 96" stroke="#3a3f42" stroke-width="3"/>'}<path d="M126 96L166 124" stroke="#444a4e" stroke-width="13" stroke-linecap="round"/></svg>`;
  else if (['disc', 'travel', 'tcc'].includes(k)) g = `<svg viewBox="0 0 200 96"><rect x="10" y="22" width="180" height="17" fill="#c4c9cc"/>${[...Array(30)].map((_, i) => `<path d="M${20 + i * 5.6} 39v-${i % 5 ? 5 : 9}" stroke="#333"/>`).join('')}<path d="M10 22h15v58l-7 6-8-10z" fill="#9aa1a5"/><path d="M${32 + v * 6} 14h60v32h-46v34l-7 6-7-10z" fill="#b1b7ba"/><rect x="${50 + v * 6}" y="17" width="38" height="17" fill="#d8e0cf"/><text x="${69 + v * 6}" y="30" font-size="12" text-anchor="middle" fill="#1b1b1b">${it(v, 1)}</text></svg>`;
  else if (['valve', 'sync', 'fork', 'pack'].includes(k)) g = `<svg viewBox="0 0 200 110"><rect x="8" y="62" width="70" height="34" rx="6" fill="#5b6165"/>${[-26, -17, -8, 1, 10].map((a, i) => `<rect x="56" y="74" width="128" height="${7 + (i === 4 ? 3 : 0)}" rx="3" fill="${i === 4 ? '#f1d9a8' : '#c4c9cc'}" stroke="#555" transform="rotate(${a} 62 78)"/>`).join('')}<circle cx="62" cy="78" r="6" fill="#222"/><text x="122" y="102" font-size="12" fill="#1b1b1b" transform="rotate(10 62 78)" dy="-19">${value}</text></svg>`;
  else g = k === 'press' ? dial({ dct: 20, auto: 15, cvt: 60 }[S.box], v, 'bar') : k === 'bear' ? dial(1, v * 5, 'mm × 0,2') : k === 'oil' ? dial(6, v, 'bar') : k === 'sparkplug' ? dial(S.diesel ? 40 : 20, v, 'bar') : dial(1, v, 'mm');
  b.innerHTML = `<small>${pname(id)}${note ? ', ' + note : ''}</small>${g}<b>${value}</b>`; b.hidden = false; clearTimeout(showInstr.t); showInstr.t = setTimeout(() => b.hidden = true, 7000);
}
function drawReads() {
  const l = Object.values(S.reads); $('noRead').hidden = l.length > 0; $('reads').hidden = !l.length; const es = o => o === undefined ? '<td class="esito"></td>' : `<td class="esito ${o ? 'ok' : 'ko'}">${o ? 'nella norma' : 'fuori norma'}</td>`;
  $('reads').tBodies[0].innerHTML = l.map(r => `<tr><td>${pname(r.id)}</td><td>${r.value}${/^spark/.test(r.id) && !r.wetDone ? `<button data-wet="${r.id}">Prova a umido</button>` : ''}</td>${es(r.ok)}</tr>${r.wetDone ? `<tr><td>con olio nel cilindro</td><td>${r.wet.value}</td>${es(r.wet.ok)}</tr>` : ''}`).join('');
}
$('reads').onclick = e => { const id = e.target.dataset.wet; if (!id) return; S.reads[id].wetDone = true; showInstr(id, S.reads[id].wet.value, 'a umido'); drawReads(); };
const GREF = { manual: [['Spessore disco frizione', 'almeno 6,5 mm'], ['Corsa reggispinta', '8-9 mm'], ['Gioco sincronizzatori', 'almeno 0,8 mm'], ['Gioco forcelle', 'max 0,5 mm'], ['Gioco radiale cuscinetto', 'max 0,05 mm'], ['Olio', 'pulito, a livello']], dct: [['Gioco pacchi K1 e K2', '0,8-2,0 mm'], ['Gioco forcelle', 'max 0,5 mm'], ['Gioco radiale cuscinetto', 'max 0,05 mm'], ['Pressione olio al minimo', '8-10 bar']], auto: [['Gioco dei pacchi', '0,8-1,8 mm'], ['Attrito frizione di blocco', 'almeno 0,8 mm'], ['Pressione olio al minimo', '4,5-6 bar'], ['Innesti 1ª', 'A + D'], ['Innesti 2ª', 'A + C'], ['Innesti 3ª', 'A + B'], ['Innesti 4ª', 'A + E'], ['Innesti 5ª', 'B + E'], ['Innesti 6ª', 'C + E']], cvt: [['Pressione olio al minimo', '16-20 bar'], ['Coni delle pulegge', 'senza rigature'], ['Rapporto', 'da 2,45 a 0,42']] };
function drawRefs() { $('refs').innerHTML = (C() ? pick2(RL[S.mod]) : G() ? GREF[S.box] : [['Gioco valvole', '0,15-0,20 mm'], ['Compressione', S.diesel ? 'almeno 25 bar' : 'almeno 11,5 bar'], ['Differenza tra cilindri', 'max 10%'], ['Pressione olio al minimo, a caldo', 'almeno 1,5 bar'], ['Planarità testata', 'max 0,05 mm'], ['Gioco assiale albero', '0,07-0,30 mm'], ['Temperatura di esercizio', '87-97 °C']]).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); }

/* ---------- avviamento e cruscotto ---------- */
async function ignition(on) {
  if (on && HM()) { if (S.safe.size || S.safeT) return hint('L\'auto è in fase di messa in sicurezza: per accenderla rimettila in servizio.', 'Rimetti in servizio', restoreHv); sim.charging = false; S.triedReady = true; }
  if (on && CAB()) { if (S.view === 'bench' && [...U().off].some(x => !['trim', 'speaker', 'filter', 'boots'].includes(x))) return hint('Rimonta i pezzi prima di dare corrente.', 'Rimonta tutto', () => $('allOn').click()); sim.start(); sound.start(); }
  else if (on && C()) { if (S.view === 'bench' && S.mod === 'exhaust') return hint('Al banco lo scarico è staccato dal motore.', 'Vai sotto l\'auto', () => { setView('lift'); ignition(true); }); if (S.view === 'bench' && U().off.size) return hint('Rimonta i pezzi prima di avviare.', 'Rimonta tutto', () => $('allOn').click()); sim.start(); sound.start(); }
  else if (on && G()) { if (S.view === 'bench' && U().off.size) return hint('Il cambio è smontato: rimontalo prima di farlo girare.', 'Rimonta tutto', () => $('allOn').click()); if (sim.start()) sound.start(); }
  else if (on) { const e = scene.engine.st; if (scene.engine.off.size && !(scene.engine.off.size === 1 && !e.cover)) return hint('Il motore è smontato: rimontalo prima di avviare.', 'Rimonta tutto', () => $('allOn').click()); if (!e.cover && S.view !== 'bench') return hint('Rimonta il copritestata prima di avviare: l\'olio schizzerebbe fuori.', 'Rimonta e avvia', () => { openUp('cover'); ignition(true); }); if (sim.T < 40 && S.view !== 'bench') hint(`Il riscaldamento del motore scorre ${TIME_ACCEL} volte più veloce del reale.`); sim.start(); sound.start(); }
  else { sim.stop(); sim.throttle = 0; $('thr').value = 0; if (C() && S.view === 'bench') sim.kmh = 0; } drawIgn();
}
function drawIgn() { const b = $('ign'); b.textContent = HM() ? (sim.running ? 'Spegni auto' : 'Accendi auto') : cr('align') ? (sim.running ? 'Ferma l\'auto' : 'Prova su strada') : sim.cranking ? 'Rilascia la chiave' : QU() ? (sim.running ? 'Spegni quadro' : 'Accendi quadro') : sim.running ? 'Spegni motore' : 'Avvia motore'; b.classList.toggle('on', sim.running || !!sim.cranking || HM() && sim.pre > 0); $('thr').disabled = !sim.running || QU() || cr('align'); if (!sim.running) $('thr').value = 0; }
/* comandi del cambio */
const ROADS = [['liscia', 'Liscia'], ['sconnessa', 'Sconnessa'], ['dossi', 'Dossi']]; let asst = null;
function drawShift() {
  const bar = !E() && S.mod !== 'exhaust', fl = FL(), co = fl && kindOf() === 'cool', ij = INJ(), bo = FE() && !ij, es = ES(), ec = EL() && !es, hm = HM(), fb = FB(), fc = FC(); $('shift').hidden = !bar; $('thr').parentElement.hidden = NT() || CR() && !cr('ign'); document.querySelector('.stage').classList.toggle('gears', bar); if (!bar) return; const m = G() && S.box === 'manual', br = S.mod === 'brakes', su = S.mod === 'susp', cl = cab('clima'), po = cab('porta'), st = cab('sterzo');
  $('cluRow').hidden = !m && !br && !cl && !st && !fb && !fc && !hm; $('esp').hidden = !fb; $('brk').hidden = po || st || NT() || CR() || fl && !co && !fb && !TR() && !ES() && !(hm && kindOf() === 'bev'); $('thrLab').textContent = FE() && !INJ() ? 'Carico (tasto W)' : 'Acceleratore (tasto W)'; $('tCold').hidden = $('tHot').hidden = !cl; $('cluLab').textContent = cl ? 'Temperatura dell\'aria' : st ? 'Volante: sinistra - destra' : br || fb || hm ? 'Pedale freno (tasto S)' : 'Pedale frizione (tasto C)'; $('asstRow').hidden = !m; $('push').hidden = !su && !fb; $('push').textContent = fb ? 'Vai a 80' : 'Spingi il cofano'; $('brk').textContent = TR() ? 'Freno (S)' : hm ? 'Collega ricarica' : es ? 'Iniezione staccata' : fb ? 'ABS spento' : fl ? 'Auto in marcia' : cl ? 'Clima A/C' : br ? 'Freno a mano' : 'Freno (S)'; $('sel').hidden = br || st || hm;
  $('sel').innerHTML = (hm ? [] : CR() ? { ign: [['c1', 'Candela 1'], ['c2', '2'], ['c3', '3'], ['c4', '4'], ['lento', 'Al rallentatore']], align: [['toe', 'Convergenza'], ['camb', 'Campanatura'], ['cast', 'Incidenza'], ['thr', 'Spinta']], tagl: [['30', '30.000 km'], ['60', '60.000'], ['90', '90.000'], ['120', '120.000']] }[kindOf()] : NT() ? { luci: [['drl', 'Luci diurne'], ['low', 'Anabbaglianti'], ['high', 'Abbaglianti'], ['turn', 'Freccia sinistra'], ['stop', 'Freno']], srs: [['fermo', 'Tutto fermo'], ['urto', 'Prova d\'urto']], can: [['tutto', 'Parlano tutte'], ['motore', 'Motore'], ['abs', 'ABS'], ['quadro', 'Quadro'], ['lento', 'Al rallentatore']], adas: [['front', 'Auto davanti'], ['brake', 'L\'auto davanti frena'], ['lane', 'Corsia'], ['park', 'Parcheggio']] }[kindOf()] : EM() ? [[0, 'Minimo'], [1, 'Medio carico'], [2, 'Pieno carico']] : TR() ? [['dritto', 'Rettilineo'], ['curva', 'Curva'], ['neve', AWD() ? 'Neve davanti' : 'Ruota sul ghiaccio']] : es ? [['all', 'Tutto'], ['cmd', 'Comando'], ['pow', 'Potenza'], ['slow', 'Al rallentatore']] : ec ? [[0, 'Senza carichi'], [1, 'Fari'], [2, 'Tutto acceso']] : ij ? [['lento', 'Ciclo lento'], ['medio', 'Medio'], ['fermo', 'Ferma']] : bo ? [[1500, '1500 giri'], [2500, '2500 giri'], [4000, '4000 giri']] : fb ? [['asciutto', 'Asciutto'], ['bagnato', 'Bagnato'], ['ghiaccio', 'Ghiaccio']] : fc ? [['N', 'Folle'], ['1', '1ª inserita']] : fl ? (co ? [['all', 'Tutto'], ['small', 'Circuito piccolo'], ['big', 'Radiatore'], ['heat', 'Riscaldamento']] : [['all', 'Tutto'], ['del', 'Mandata'], ['ret', 'Ritorno in coppa']]) : cl ? [0, 1, 2, 3, 4].map(n => [n, String(n)]) : po ? [[1, 'Alza il vetro'], [0, 'Fermo'], [-1, 'Abbassa']] : su ? ROADS : (G() ? m ? ['N', 1, 2, 3, 4, 5] : ['P', 'N', 'D'] : []).map(g => [g, m && g !== 'N' ? g + 'ª' : g])).map(([g, n]) => `<button data-g="${g}">${n}</button>`).join('');
}
function choose(g) { if (CR()) { sim.choose(String(g)); return; } if (NT()) { if (g === 'urto') { if (!sim.running) return hint('La prova si fa a quadro acceso.', 'Accendi quadro', () => { ignition(true); if (sim.running) sim.choose(g); }); if (U().off.size) return hint('Rimonta i pezzi prima della prova.', 'Rimonta tutto', () => $('allOn').click()); } sim.choose(g); return; } if (EM()) { sim.set = g; sim.tl = sim.t; return; } if (TR()) { sim.scen = g; return; } if (ES()) { if (g === 'slow') sim.slow = !sim.slow; else { sim.path = g; U().path(g); } return; } if (EL()) { sim.load = g; return; } if (INJ()) { sim.cs = g; return; } if (FE()) { sim.set = g; sim.tl = sim.t; return; } if (FB()) { sim.grip = g; return; } if (FC()) { sim.gearIn(g === 1); return; } if (FL()) { sim.path = g; U().path(g); return; } if (cab('clima')) { sim.blow = g; return; } if (cab('porta')) { if (!sim.running && g) return hint('I vetri elettrici funzionano a quadro acceso.', 'Accendi quadro', () => ignition(true)); sim.cmd = g; return; } if (G() && S.view === 'bay' && g !== 'N' && g !== 'P') return hint('A cofano aperto l\'auto resta ferma: per provare le marce torna al veicolo.', 'Vai al veicolo', () => setView('car')); if (S.mod === 'susp') { sim.road = g; return; } if (!G()) return; if (S.box === 'manual' && $('asst').checked && sim.running) { asst = { g, t: 0, tries: 0, go: sim.kmh < 4 && g !== 'N', thr: sim.throttle }; return; } sim.select(g); }
$('sel').onclick = e => { const g = e.target.dataset.g; if (g) choose(isNaN(g) ? g : +g); };
$('tCold').onclick = () => setClima(sim.blow, 0, sim.ac); $('tHot').onclick = () => setClima(sim.blow, 1, sim.ac);
$('push').onclick = () => { if (!FB()) return sim.push(); if (U().off.size) return hint('Rimonta i pezzi prima di provare.', 'Rimonta tutto', () => $('allOn').click()); if (!sim.running) ignition(true); sim.pedal = 0; $('clu').value = 0; sim.kmh = 80; sim.w = [80, 80, 80, 80]; };
$('esp').onclick = () => { if (sim.kmh < 25) return hint('L\'ESP interviene in movimento.', 'Vai a 80 km/h', () => { $('push').onclick(); setTimeout(() => sim.skid?.(), 600); }); sim.skid(); };
/* cambiata assistita: preme la frizione, inserisce la marcia e rilascia piano */
function assist(dt) {
  if (!asst) return; const a = asst; a.t += dt; const gas = v => { sim.throttle = v; $('thr').value = v * 100; }, ped = v => { sim.clutchPedal = v; $('clu').value = v * 100; };
  if (!a.in) { gas(0); ped(1); if (sim.open > .93 && a.t > .35 + a.tries * .7) { sim.select(a.g); if (sim.gear === (a.g === 'N' ? 0 : a.g) || ++a.tries > 3) a.in = true; } return; }
  if (a.go) gas(Math.min(.3, sim.throttle + dt * .5)); const p = sim.clutchPedal - dt * (a.go ? .55 : 1.5); ped(Math.max(0, p)); if (p <= 0) { gas(a.go ? Math.max(.3, a.thr) : a.thr); asst = null; }
}
/* tastiera: permette di usare più pedali insieme */
const K = {}; let gasKey = false, cluKey = false;
const keyOf = e => ({ KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyC: 'c' })[e.code];
addEventListener('keydown', e => {
  if (/^(SELECT|TEXTAREA)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return; const k = keyOf(e); if (k) { K[k] = true; e.preventDefault(); if (document.activeElement?.type === 'range') document.activeElement.blur(); return; }
  if (e.repeat) return; if (e.code === 'KeyA') $('ign').click(); else if (G() && /^(Digit|Numpad)[0-5]$/.test(e.code) && S.box === 'manual') { const n = +e.code.slice(-1); choose(n || 'N'); } else if (G() && S.box !== 'manual' && ['KeyP', 'KeyN', 'KeyD'].includes(e.code)) choose(e.code.slice(-1)); else if (G() && e.code === 'KeyN') choose('N');
});
addEventListener('keyup', e => { const k = keyOf(e); if (k) K[k] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
function pedals(dt) {
  if (sim.running && (K.w || gasKey)) { gasKey = true; sim.throttle = K.w ? Math.min(1, sim.throttle + dt * .6) : Math.max(0, sim.throttle - dt * 3); if (!K.w && !sim.throttle) gasKey = false; $('thr').value = sim.throttle * 100; }
  const br = BR(), man = CL(), c = br ? K.s : man && K.c, key = br ? 'pedal' : 'clutchPedal';
  if ((br || man) && (c || cluKey)) { cluKey = true; sim[key] = c ? Math.min(1, sim[key] + dt * (br ? 1.6 : 6)) : Math.max(0, sim[key] - dt * (br ? 6 : .7)); if (!c && !sim[key]) cluKey = false; $('clu').value = sim[key] * 100; }
  if (!br && (G() || S.mod === 'susp' || TR()) && (K.s || pedals.s)) { sim.brake = !!K.s; pedals.s = K.s; } assist(dt);
}
$('clu').oninput = e => { sim[cab('clima') ? 'hot' : cab('sterzo') ? 'target' : BR() ? 'pedal' : 'clutchPedal'] = e.target.value / 100; };
$('brk').onclick = () => { if (HM()) { if (S.safe.size || S.safeT) return hint('Durante la messa in sicurezza non si collega la ricarica.'); if (sim.running || sim.kmh) return hint('La ricarica si collega ad auto spenta.', 'Spegni', () => { ignition(false); sim.kmh = 0; }); if (U().off.size) return hint('Rimonta i pezzi prima di ricaricare.', 'Rimonta tutto', () => $('allOn').click()); sim.charging = !sim.charging; return; } const k = ES() ? 'noInj' : FB() ? 'noAbs' : TR() ? 'brake' : FL() ? 'drive' : CAB() ? 'ac' : S.mod === 'brakes' ? 'hand' : 'brake'; sim[k] = !sim[k]; S.acT = sim.t; };
const MSG = { stall: 'Il motore si è spento: rilascia la frizione più piano, dando un po\' di gas.', 'no-clutch': 'Hai grattato: premi a fondo la frizione prima di cambiare marcia.', drag: 'La marcia gratta anche con la frizione premuta.', synchro: 'Questa marcia gratta anche con la frizione premuta.', pop: 'La marcia si è disinserita da sola.', 'start-gear': 'C\'è una marcia inserita: mettiti in folle o premi la frizione.', 'stop-first': 'Prima ferma l\'auto con il freno.' };
function gearTick() {
  if (E() || S.mod === 'exhaust') return; if (CR()) { let e; while ((e = sim.events.shift())) if (e === 'nostart') hint('Il motorino gira, ma il motore non parte.'); const lr = sim.running ? 1 : sim.cranking ? 2 : 0; if (S.lastRun !== lr) { S.lastRun = lr; drawIgn(); } for (const b of $('sel').children) b.setAttribute('aria-pressed', b.dataset.g === 'lento' ? !!sim.slow : b.dataset.g === sim.set); $('gearNow').textContent = cr('ign') ? (sim.running ? `Anticipo ${Math.round(sim.adv)}°` : sim.cranking ? 'Il motorino gira' : 'Motore spento') : cr('align') ? (sim.kmh > 1 ? `${Math.round(sim.kmh)} km/h` : 'Auto sul ponte') : sim.running ? 'Quadro acceso' : 'Quadro spento'; return; } if (NT()) { for (const b of $('sel').children) b.setAttribute('aria-pressed', b.dataset.g === sim.set); $('gearNow').textContent = !sim.running ? (nt('can') ? 'La rete dorme' : 'Quadro spento') : nt('luci') ? (sim.set === 'turn' && fault.sim.turn ? 'Lampeggio troppo veloce' : 'Quadro acceso') : nt('srs') ? (sim.ct >= 0 ? `${Math.round(sim.ct)} millesimi di secondo` : 'Quadro acceso') : nt('can') ? (fault.sim.dead === 'all' ? 'Nessun messaggio' : 'Messaggi in corso') : sim.set === 'park' ? 'Retromarcia inserita' : `${Math.round(sim.own)} km/h, distanza ${Math.round(sim.dist)} m`; return; } if (EM() || TR()) { for (const b of $('sel').children) b.setAttribute('aria-pressed', b.dataset.g === String(EM() ? sim.set : sim.scen)); $('brk').setAttribute('aria-pressed', !!sim.brake); const w = sim.w, mx = w && Math.max(...w) * .31 * 3.6; $('gearNow').textContent = EM() ? (kindOf() === 'egr' ? `EGR aperta ${Math.round(sim.egr * 100)}%` : `NOx eliminati ${Math.round(sim.eff * 100)}%`) : mx - sim.kmh > 14 ? 'Slittano le ruote sul ghiaccio'.replace('Slittano le ruote', AWD() ? 'Slittano le ruote' : 'Slitta la ruota') : AWD() ? `Dietro ${Math.round(Math.max(0, (sim.F[2] + sim.F[3]) / Math.max(200, sim.F.reduce((a, b) => a + Math.max(0, b), 0))) * 100)}% della spinta` : sim.scen === 'curva' && sim.kmh > 3 ? 'I satelliti girano' : sim.kmh > 3 ? 'I satelliti sono fermi' : 'Ferma'; return; } if (HM()) { let e; while ((e = sim.events.shift())) if (e === 'noready') hint('READY non compare. Leggi i codici e controlla la batteria a 12 V.'); const lr = sim.running ? 1 : sim.pre ? 2 : 0; if (S.lastRun !== lr) { S.lastRun = lr; drawIgn(); } $('brk').setAttribute('aria-pressed', !!sim.charging); $('gearNow').textContent = S.safeT ? `Attesa ${Math.ceil(S.safeT)} min: ${Math.round(sim.Vc)} V` : S.safe.size ? (sim.plug && S.safe.has('wait') ? 'Condensatori 0 V' : `Condensatori ${Math.round(sim.Vc)} V`) : sim.mode; return; } if (EL()) { if (S.lastRun !== (sim.running ? 1 : sim.cranking ? 2 : 0)) { S.lastRun = sim.running ? 1 : sim.cranking ? 2 : 0; drawIgn(); } for (const b of $('sel').children) b.setAttribute('aria-pressed', ES() ? b.dataset.g === 'slow' ? !!sim.slow : b.dataset.g === sim.path : b.dataset.g === String(sim.load)); if (ES()) $('brk').setAttribute('aria-pressed', !!sim.noInj); $('gearNow').textContent = ES() ? (sim.running ? 'Motore avviato' : sim.cranking ? (sim.plunge > .9 ? sim.rpm > 60 ? 'Il motorino gira' : 'Solenoide inserito' : 'Chiave girata') : 'Chiave su spento') : !sim.running ? 'Motore spento' : sim.Ib > 1 ? 'La batteria si carica' : 'La batteria si scarica'; return; } if (FE()) { const v = String(INJ() ? sim.cs : sim.set); for (const b of $('sel').children) b.setAttribute('aria-pressed', b.dataset.g === v); $('gearNow').textContent = INJ() ? sim.phase4 : `Potenza ${Math.round(sim.kw || 0)} kW`; return; } if (FB()) { for (const b of $('sel').children) b.setAttribute('aria-pressed', b.dataset.g === sim.grip); $('brk').setAttribute('aria-pressed', !!sim.noAbs); $('gearNow').textContent = sim.esp > 0 && sim.pump ? 'ESP: frena ant. destra' : sim.absOn ? 'ABS in funzione' : sim.locked ? 'Ruote bloccate' : sim.kmh === 0 && sim.last ? `Arresto da ${Math.round(sim.lastV)}: ${Math.round(sim.last)} m` : `Pressione ${Math.round(sim.pB)} bar`; return; } if (FC()) { let e; while ((e = sim.events.shift())) { hint(MSG[e]); if (e === 'stall') drawIgn(); } for (const b of $('sel').children) b.setAttribute('aria-pressed', (b.dataset.g === '1') === sim.inG); $('gearNow').textContent = sim.open > .97 ? 'Frizione staccata' : Math.abs(sim.rpm - sim.nd) > 60 && sim.rpm > 60 ? 'La frizione slitta' : 'Frizione attaccata'; return; } if (FL()) { for (const b of $('sel').children) b.setAttribute('aria-pressed', b.dataset.g === sim.path); $('brk').setAttribute('aria-pressed', !!sim.drive); $('gearNow').textContent = kindOf() === 'oil' ? (sim.T < 75 ? 'Olio freddo' : 'Olio caldo') : sim.opening < .02 ? 'Termostato chiuso' : `Termostato aperto ${Math.round(sim.opening * 100)}%`; return; } if (CAB()) { const s = String(cab('clima') ? sim.blow : sim.cmd); for (const b of $('sel').children) b.setAttribute('aria-pressed', b.dataset.g === s); $('brk').setAttribute('aria-pressed', !!sim.ac); $('gearNow').textContent = cab('clima') ? (sim.running && !sim.flow ? 'Ventola ferma' : 'Ventola ' + sim.blow) : cab('porta') ? `Vetro alzato ${Math.round(sim.win * 100)}%` : sim.effort > 9 ? 'Volante duro' : `Volante ${Math.round(Math.abs(sim.wheelA))}°`; return; } if (C()) {
    $('brk').setAttribute('aria-pressed', !!(S.mod === 'brakes' ? sim.hand : sim.brake)); if (S.mod === 'susp') { for (const b of $('sel').children) b.setAttribute('aria-pressed', sim.road === b.dataset.g); $('gearNow').textContent = sim.pull && sim.kmh > 10 ? 'Tira a destra' : `Molla ${it(Math.abs(sim.travel), 0)} mm`; return; }
    const p = Math.abs(sim.pull) > .08 && sim.kmh > 2; $('gearNow').textContent = p ? (sim.pull > 0 ? 'Tira a destra' : 'Tira a sinistra') : sim.shake > .12 ? 'Il pedale pulsa' : sim.kmh === 0 && sim.last ? `Arresto da ${Math.round(sim.lastV)}: ${Math.round(sim.last)} m` : `Pressione ${Math.round(sim.press)} bar`; return;
  }
  let e; while ((e = sim.events.shift())) { hint(MSG[e]); if (e === 'stall') drawIgn(); } for (const b of $('sel').children) b.setAttribute('aria-pressed', String(sim.sel) === b.dataset.g); const b = sim.brake; if (($('brk').getAttribute('aria-pressed') === 'true') !== !!b) $('brk').setAttribute('aria-pressed', !!b); $('gearNow').textContent = S.box === 'manual' ? (sim.gear ? sim.gear + 'ª marcia' : 'Folle') : S.box === 'cvt' ? (sim.gear ? 'Rapporto ' + it(sim.ratio, 2) : sim.sel === 'P' ? 'Parcheggio' : 'Folle') : sim.gear ? `${sim.gear}ª marcia` : sim.sel === 'P' ? 'Parcheggio' : 'Folle'; }
// a cofano aperto o sul ponte l'auto resta ferma, in folle
const still = () => S.view === 'bay' && !XE() || S.view === 'lift' && (S.mod === 'brakes' || S.mod === 'susp') || CAB() && !cab('sterzo');
const codes = () => S.cleared && (S.fixed || sim.runTime < 8) ? [] : fault.dtc;
let clT = 0; function dash(dt) {
  const s = Math.floor((Date.now() - S.t0) / 1000), mm = v => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; if (!S.over && !S.play && !LEZ()) { const lim = limit(); $('timer').textContent = mm(s) + (S.mode === 'exam' && lim ? ' / ' + mm(lim) : ''); $('timer').className = s >= (S.mode === 'exam' && lim || 900) ? 'late' : ''; }
  clT += dt; if (clT < .06) return; clT = 0; const on = sim.running, chk = on && sim.runTime < 1.3, c = on && codes().length > 0, br = S.mod === 'brakes', L = (k, v) => chk || on && !!v, flk = i => fault.lamp === 'flick' && Math.sin(sim.t * .9 + i * 2.1) + Math.sin(sim.t * 2.3 + i) > .8;
  const st = { rpm: sim.rpmNow ?? sim.rpm, kmh: sim.kmh, T: sim.Tg ?? sim.T, on, bev: BEV(), P: sim.P, soc: sim.soc, diesel: EM() || FE() || HM() ? dies() : S.diesel && !FL() && !br && !CAB() && S.mod !== 'susp', text: !on ? '' : cr('tagl') ? (fault.sim.rst || fault.sim.oil ? 'Tagliando scaduto' : 'Quadro acceso') : HM() ? (sim.kmh < 1 ? 'READY' : Math.round(sim.kmh) + ' km/h') : NT() ? (nt('adas') && sim.own > 1 ? Math.round(sim.own) + ' km/h' : 'Quadro acceso') : TR() || FB() || FC() || cr('align') ? Math.round(sim.kmh) + ' km/h' : FL() && sim.drive ? 'In marcia' : XE() ? 'Folle' : cab('porta') ? 'Quadro acceso' : CAB() ? 'Folle' : G() ? $('gearNow').textContent : sim.neutral ? 'Folle' : Math.round(sim.kmh) + ' km/h',
    lamps: { ...(cr('tagl') ? { serv: L('serv', fault.sim.rst || fault.sim.oil) } : {}), mil: L('mil', NT() ? fault.lamp === 'all' || flk(0) : (c || fault.lamp === 'hv') && XE()), ...(NT() ? { srs: L('srs', fault.lamp === 'srs' || fault.lamp === 'all' || flk(3)), adas: L('adas', fault.lamp === 'adas'), bulb: L('bulb', fault.lamp === 'bulb'), beam: on && nt('luci') && sim.set === 'high', low: on && nt('luci') && sim.set === 'low', turn: on && sim.turnOn } : {}), ...(G() && S.box !== 'manual' ? { gear: L('gear', c) } : {}), ...(S.diesel && (E() || S.mod === 'exhaust') ? { dpf: L('dpf', c && /^P245|^P2463/.test(codes()[0].code)) } : {}), abs: L('abs', NT() && (['abs', 'all'].includes(fault.lamp) || flk(1)) || FB() && (fault.lamp === 'abs' || sim.noAbs || (sim.absOn || sim.esp > 0) && Date.now() % 260 < 130) || br && (fault.lamp === 2 || sim.absOn && Date.now() % 260 < 130)), eps: L('eps', fault.lamp === 'eps' || fault.lamp === 'all'), brake: L('brake', fault.lamp === 'brake' || br && (fault.lamp === 1 || sim.hand)), oil: L('oil', fault.lamp === 'oil' || (E() || FL() && kindOf() === 'oil') && sim.oil < .76), temp: L('temp', sim.T > 115), bat: L('bat', sim.lampBat) } };
  if (NT()) { const keep = { luci: ['turn', 'low', 'beam', 'bulb', 'bat'], srs: ['srs', 'mil', 'abs', 'brake', 'bat'], can: ['srs', 'mil', 'abs', 'eps', 'brake', 'bat'], adas: ['adas', 'mil', 'abs', 'eps', 'brake'] }[kindOf()]; for (const k in st.lamps) if (!keep.includes(k)) delete st.lamps[k]; }
  if (BEV()) { st.lamps.ev = st.lamps.mil; delete st.lamps.mil; delete st.lamps.oil; delete st.lamps.temp; } drawCluster(CX, 900, 330, st); if (S.view === 'cabin') { const t = scene.car.cabinIn.tex; drawCluster(t.image.getContext('2d'), 900, 330, st); t.needsUpdate = true; }
}
const CX = $('clus').getContext('2d');

/* ---------- scanner ---------- */
const GCH = () => [
  { k: 'rpm', n: 'Giri motore', u: 'giri/min', d: 0, r: () => [0, 6500], v: () => sim.rpmNow },
  { k: 'nin', n: S.box === 'auto' ? 'Giri turbina' : 'Giri ingresso cambio', u: 'giri/min', d: 0, r: () => [0, 6500], v: () => sim.nIn },
  { k: 'slip', n: 'Slittamento', u: 'giri/min', d: 0, r: () => [-100, 1000], v: () => sim.slip },
  { k: 'kmh', n: 'Velocità', u: 'km/h', d: 0, r: () => [0, 200], v: () => sim.kmh },
  { k: 'rat', n: 'Rapporto inserito', u: '', d: 2, r: () => [0, 4.5], v: () => sim.curRatio },
  { k: 'press', n: 'Pressione olio', u: 'bar', d: 1, r: () => [0, { dct: 20, auto: 15, cvt: 55 }[S.box]], v: () => sim.press },
  { k: 'toil', n: 'Temperatura olio cambio', u: '°C', d: 0, r: () => [20, 160], v: () => sim.Toil }
];
const onv = v => sim.running ? v : 0;
const NCH = () => nt('luci') ? [{ k: 'vb', n: 'Tensione batteria', u: 'V', d: 1, r: () => [8, 16], v: () => sim.running ? 12.4 : 12.6 }, { k: 'cl', n: 'Comando anabbaglianti', u: '', d: 0, r: () => [0, 1.2], v: () => onv(sim.set === 'low' ? 1 : 0) }, { k: 'cf', n: 'Comando freccia', u: '', d: 0, r: () => [0, 1.2], v: () => sim.turnOn ? 1 : 0 }]
  : nt('srs') ? [{ k: 'ra', n: 'Linea airbag guidatore', u: 'Ω', d: 1, r: () => [0, 12], v: () => onv(fault.sim.spir ? 12 : 2.2) }, { k: 'rp', n: 'Linea pretensionatore', u: 'Ω', d: 1, r: () => [0, 12], v: () => onv(fault.sim.conn ? 6.2 + Math.sin(sim.t * 2) * 1.3 : 2.2) }, { k: 'cs', n: 'Tensione di riserva', u: 'V', d: 0, r: () => [0, 30], v: () => onv(24) }]
  : nt('can') ? [{ k: 'ld', n: 'Messaggi sulla rete', u: '%', d: 0, r: () => [0, 100], v: () => onv(fault.sim.dead === 'all' ? 0 : fault.sim.noise ? 92 : 38 + Math.sin(sim.t) * 4) }, { k: 'er', n: 'Messaggi rovinati', u: 'al minuto', d: 0, r: () => [0, 200], v: () => onv(fault.sim.noise ? 160 + Math.sin(sim.t * 3) * 20 : fault.sim.term ? 45 + Math.sin(sim.t * 2) * 20 : 0) }]
  : [{ k: 'ow', n: 'Velocità dell\'auto', u: 'km/h', d: 0, r: () => [0, 130], v: () => sim.own }, { k: 'ds', n: 'Distanza vista dal radar', u: 'm', d: 0, r: () => [0, 160], v: () => !sim.running || sim.set === 'park' || fault.sim.conn || fault.sim.paint && sim.dist > 38 ? 0 : fault.sim.aim ? 48 : sim.dist }, { k: 'st', n: 'Angolo di sterzo', u: '°', d: 0, r: () => [-20, 20], v: () => onv((fault.sim.steer ? 7 : 0) + (sim.lane || 0) * -6) }];
const RCH = () => cr('ign') ? [{ k: 'rpm', n: 'Regime motore', u: 'giri/min', d: 0, r: () => [0, 6500], v: () => fault.sim.crank ? 0 : sim.rpmNow }, { k: 'ad', n: 'Anticipo di accensione', u: '°', d: 0, r: () => [0, 40], v: () => sim.running ? sim.adv : 0 }, { k: 'mf', n: 'Accensioni mancate', u: 'su 1000', d: 0, r: () => [0, 300], v: () => !sim.running ? 0 : fault.sim.dead ? 250 : fault.sim.leak ? 130 : fault.sim.gap ? Math.round(4 + sim.throttle * 90) : 0 }] : [{ k: 'sv', n: 'Chilometri al tagliando', u: 'km', d: 0, r: () => [-16000, 16000], v: () => !sim.running ? 0 : fault.sim.rst ? -400 : fault.sim.oil ? -14000 : 12000 }];
const CCH = () => CR() ? RCH() : NT() ? NCH() : EM() ? [{ k: 'rpm', n: 'Regime motore', u: 'giri/min', d: 0, r: () => [0, 5000], v: () => sim.rpmNow }, ...(kindOf() === 'egr' ? [{ k: 'eg', n: 'Apertura EGR', u: '%', d: 0, r: () => [0, 60], v: () => sim.egr * 100, t: () => !sim.running ? 0 : [38, 32, 0][sim.set] }, { k: 'ma', n: 'Aria aspirata', u: 'kg/h', d: 0, r: () => [0, 750], v: () => sim.maf }, { k: 'te', n: 'Gas dopo il radiatore EGR', u: '°C', d: 0, r: () => [0, 450], v: () => sim.Tegr }] : [{ k: 'n1', n: 'NOx prima del catalizzatore', u: 'ppm', d: 0, r: () => [0, 1000], v: () => sim.nox1 }, { k: 'n2', n: 'NOx dopo il catalizzatore', u: 'ppm', d: 0, r: () => [0, 1000], v: () => fault.sim.nox && sim.running ? Math.max(sim.nox2, 480) : sim.nox2 }, { k: 'ts', n: 'Temperatura catalizzatore SCR', u: '°C', d: 0, r: () => [0, 500], v: () => sim.Tscr }, { k: 'pa', n: 'Pressione AdBlue', u: 'bar', d: 1, r: () => [0, 8], v: () => sim.pAd }, { k: 'lv', n: 'Livello AdBlue', u: '%', d: 0, r: () => [0, 100], v: () => fault.sim.lvl ? 4 : 97 }])]
  : AWD() ? [...['anteriore sinistra', 'anteriore destra', 'posteriore sinistra', 'posteriore destra'].map((n, i) => ({ k: 'w' + i, n: 'Ruota ' + n, u: 'km/h', d: 0, r: () => [0, 150], v: () => sim.w[i] * .31 * 3.6 })), { k: 'tc', n: 'Coppia mandata dietro', u: 'Nm', d: 0, r: () => [0, 900], v: () => Math.max(0, sim.Tc) }, { k: 'tj', n: 'Temperatura del giunto', u: '°C', d: 0, r: () => [0, 150], v: () => sim.Tj }]
  : HM() ? [{ k: 'vb', n: 'Tensione batteria di trazione', u: 'V', d: 0, r: () => [0, 450], v: () => sim.V }, { k: 'ib', n: 'Corrente (negativa se ricarica)', u: 'A', d: 0, r: () => [-200, 350], v: () => sim.I }, { k: 'sc', n: 'Carica', u: '%', d: 0, r: () => [0, 100], v: () => sim.soc }, sim.hev ? { k: 'tb', n: 'Temperatura batteria', u: '°C', d: 0, r: () => [0, 80], v: () => sim.Tbat } : { k: 'ti', n: 'Temperatura inverter', u: '°C', d: 0, r: () => [0, 130], v: () => sim.Tinv }, { k: 'v12', n: 'Batteria 12 V', u: 'V', d: 1, r: () => [8, 16], v: () => sim.V12 }]
  : EL() ? [{ k: 'rpm', n: 'Regime motore', u: 'giri/min', d: 0, r: () => [0, ES() ? 1000 : 6500], v: () => sim.rpmNow }, { k: 'vb', n: 'Tensione batteria', u: 'V', d: 1, r: () => [6, 17], v: () => sim.V }, ...(ES() ? [] : [{ k: 'al', n: 'Carico dell\'alternatore', u: '%', d: 0, r: () => [0, 100], v: () => sim.Ialt / 1.3 }, { k: 'sc', n: 'Tensione, rallentata', u: 'V', d: 2, r: () => [sim.V - 1.6, sim.V + .6], v: () => sim.scope }])]
  : INJ() ? [{ k: 'rpm', n: 'Regime motore', u: 'giri/min', d: 0, r: () => [0, 6500], v: () => sim.rpmNow }, ...(kindOf() === 'pfi' ? [{ k: 'ft', n: 'Correzione miscela', u: '%', d: 0, r: () => [-30, 30], v: () => !sim.running ? 0 : fault.sim.airleak ? 24 * sim.idle / sim.rpm : fault.sim.inj ? 9 : fault.sim.pump ? 12 : 2 }] : [{ k: 'rl', n: 'Pressione rail', u: 'bar', d: 0, r: () => [0, kindOf() === 'cr' ? 1800 : 300], v: () => sim.shownRail, t: () => sim.target }])]
  : FE() ? [{ k: 'rpm', n: 'Regime motore', u: 'giri/min', d: 0, r: () => [0, 6500], v: () => sim.rpmNow }, { k: 'bo', n: 'Pressione di sovralimentazione', u: 'bar', d: 2, r: () => [0, 2], v: () => sim.boost }, { k: 'th', n: 'Aria dopo la compressione', u: '°C', d: 0, r: () => [0, 200], v: () => sim.Thot || 25 }, { k: 'tc', n: 'Aria dopo l\'intercooler', u: '°C', d: 0, r: () => [0, 200], v: () => sim.Tcold || 25 }]
  : FB() ? [...['Ruota anteriore sinistra', 'Ruota anteriore destra', 'Ruota posteriore sinistra', 'Ruota posteriore destra'].map((n, i) => ({ k: 'w' + i, n, u: 'km/h', d: 0, r: () => [0, 100], v: () => sim.w[i] })), ...['Pressione ant. sinistra', 'Pressione ant. destra'].map((n, i) => ({ k: 'p' + i, n, u: 'bar', d: 0, r: () => [0, 115], v: () => sim.pc[i] }))]
  : FC() ? [{ k: 'rpm', n: 'Giri motore', u: 'giri/min', d: 0, r: () => [0, 6000], v: () => sim.rpm }, { k: 'nd', n: 'Giri ingresso cambio', u: 'giri/min', d: 0, r: () => [0, 6000], v: () => sim.nd }] : FL() ? [{ k: 'rpm', n: 'Regime motore', u: 'giri/min', d: 0, r: () => [0, 6500], v: () => sim.rpmNow }, { k: 'T', n: 'Temperatura liquido', u: '°C', d: 0, r: () => [-40, 135], v: () => sim.Tg ?? sim.T }, ...(kindOf() === 'cool' ? [{ k: 'fan', n: 'Comando ventola', u: '%', d: 0, r: () => [0, 100], v: () => sim.running && (sim.fan || sim.T > 97 || fault.sim.sensor) ? 100 : 0 }] : [])] : cab('clima') ? [{ k: 'tev', n: 'Temperatura evaporatore', u: '°C', d: 0, r: () => [0, 40], v: () => sim.Tev }, { k: 'tout', n: 'Temperatura aria in uscita', u: '°C', d: 0, r: () => [0, 80], v: () => sim.Tout }, { k: 'ph', n: 'Pressione refrigerante, lato alta', u: 'bar', d: 1, r: () => [0, 25], v: () => sim.highP }, { k: 'mix', n: 'Portella richiesta', u: '%', d: 0, r: () => [0, 100], v: () => sim.hot * 100 }]
  : cab('porta') ? [{ k: 'pul', n: 'Pulsante (1 su, -1 giù)', u: '', d: 0, r: () => [-1.2, 1.2], v: () => sim.cmd }, { k: 'amp', n: 'Corrente motorino', u: 'A', d: 1, r: () => [0, 22], v: () => sim.amp }]
  : cab('sterzo') ? [{ k: 'ang', n: 'Angolo volante', u: '°', d: 0, r: () => [-450, 450], v: () => sim.wheelA }, { k: 'cop', n: 'Coppia sul volante', u: 'Nm', d: 1, r: () => [0, 20], v: () => fault.lamp === 'eps' ? 0 : sim.effort }, { k: 'kmh', n: 'Velocità', u: 'km/h', d: 0, r: () => [0, 170], v: () => sim.kmh }]
  : S.mod === 'brakes' ? [...[['fl', 'Ruota anteriore sinistra'], ['fr', 'Ruota anteriore destra'], ['rl', 'Ruota posteriore sinistra'], ['rr', 'Ruota posteriore destra']].map(([k, n]) => ({ k, n, u: 'km/h', d: 0, r: () => [0, 170], v: () => sim.w[k] })), { k: 'pr', n: 'Pressione circuito', u: 'bar', d: 0, r: () => [0, 100], v: () => sim.press }]
  : [{ k: 'rpm', n: 'Regime motore', u: 'giri/min', d: 0, r: () => [0, 6500], v: () => sim.rpmNow }, { k: 'T', n: 'Temperatura liquido', u: '°C', d: 0, r: () => [20, 135], v: () => sim.T }, ...(S.diesel ? [{ k: 'dpf', n: 'Pressione differenziale filtro', u: 'kPa', d: 1, r: () => [0, 40], v: () => sim.dpf }, { k: 'soot', n: 'Fuliggine calcolata', u: '%', d: 0, r: () => [0, 200], v: () => sim.soot }] : [{ k: 'lpre', n: 'Sonda lambda a monte', u: 'V', d: 2, r: () => [0, 1], v: () => sim.lamPre }, { k: 'lpost', n: 'Sonda lambda a valle', u: 'V', d: 2, r: () => [0, 1], v: () => sim.lamPost }]), { k: 'te', n: 'Temperatura gas a monte', u: '°C', d: 0, r: () => [0, 800], v: () => sim.Tpre }];
const CH = () => C() ? CCH() : G() ? GCH() : [
  { k: 'rpm', n: 'Regime motore', u: 'giri/min', d: 0, r: () => { const c = sim.rpm < 60 ? 800 : Math.round(sim.rpm / 200) * 200; return [c - 200, c + 200]; }, v: () => sim.rpmNow },
  { k: 'T', n: 'Temperatura liquido', u: '°C', d: 1, r: () => [20, 135], v: () => sim.T },
  { k: 'oil', n: 'Pressione olio', u: 'bar', d: 2, r: () => [0, 5.5], v: () => sim.oil },
  { k: 'vib', n: 'Vibrazione', u: 'mm/s', d: 1, r: () => [0, Math.max(6, ...S.hist.vib || [0])], v: () => sim.vib },
  ...(S.diesel ? [{ k: 'rail', n: 'Pressione rail', u: 'bar', d: 0, r: () => [0, 1800], v: () => sim.rail, t: () => sim.railTarget }] : [])
];
function drawScan() {
  $('scOff').hidden = S.scan; $('scBody').hidden = !S.scan; $('scLed').className = S.scan ? 'on' : ''; const man = G() && S.box === 'manual' || S.mod === 'susp' || TR() && !AWD() || cr('align'), ecu = cr('tagl') ? 'Quadro' : NT() ? { luci: 'Luci', srs: 'Airbag', can: 'Tutte le centraline', adas: 'Assistenza alla guida' }[S.ck.net] : AWD() ? 'Trazione integrale' : HM() ? 'Alta tensione' : FB() ? 'ABS' : CAB() ? { clima: 'Clima', porta: 'Porte', sterzo: 'Servosterzo' }[S.ck.cabin] : G() ? 'Cambio' : S.mod === 'brakes' ? 'ABS' : 'Motore'; $('scState').textContent = man ? 'Nessuna centralina coinvolta' : S.scan ? 'Collegato: ' + (nt('can') ? '' : 'centralina ') + (ecu === 'ABS' ? ecu : ecu.toLowerCase()) : 'Scanner non collegato'; $('scOn').hidden = man; $('scOff').firstElementChild.textContent = man ? (G() ? 'Il cambio manuale' : TR() ? 'Questo differenziale' : cr('align') ? 'La geometria delle ruote' : 'Questa sospensione') + ' non ha una centralina: la diagnosi si fa provando l\'auto, ascoltando e misurando.' : 'Collega lo scanner alla presa OBD del veicolo.'; if (!S.scan) return;
  $('ecus').innerHTML = `<button aria-pressed="true">${ecu}</button>` + ''; $('scTabs').lastElementChild.hidden = !E();
  for (const b of $('scTabs').children) b.setAttribute('aria-pressed', b.dataset.s === S.stab); for (const t of ['dtc', 'live', 'wave']) $('s-' + t).hidden = t !== S.stab;
  if (S.stab === 'dtc') { const c = codes(); S.shown = c.length; $('s-dtc').innerHTML = (c.length ? c.map(d => `<div class="dtc"><b>${d.code}</b>${d.desc}</div>`).join('') + `<details><summary>Condizioni al momento del guasto</summary><dl>${fault.freeze.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details><button id="clr" style="margin-top:10px">Cancella codici</button>` : `<p>${S.cleared ? `Memoria cancellata. ${QU() ? 'Accendi il quadro' : 'Avvia il motore'} e controlla se il codice ritorna.` : nt('luci') || cr('tagl') ? 'Nessun codice in memoria. Molti difetti si trovano solo guardando e misurando.' : 'Nessun codice in memoria. Il guasto potrebbe essere solo meccanico.'}</p>`); if ($('clr')) $('clr').onclick = () => { S.cleared++; sim.runTime = 0; drawScan(); }; }
  if (S.stab === 'live') { $('s-live').innerHTML = (sim.running ? '' : `<p>${QU() ? 'Accendi il quadro' : 'Avvia il motore'} per leggere i parametri.</p>`) + CH().map(c => `<div class="ch"><div><span>${c.n}</span><b id="v-${c.k}"></b></div><canvas id="c-${c.k}" width="640" height="104"></canvas></div>`).join('') + (S.diesel && E() ? '<div class="ch"><div><span>Correzione iniettori</span></div><canvas id="c-trim" width="640" height="150"></canvas></div>' : ''); }
}
let liveT = 0; function live(dt) {
  if (!S.scan) return; if (S.stab === 'dtc' && codes().length !== S.shown) return drawScan();
  liveT += dt; if (liveT < .1) return; liveT = 0;
  for (const c of CH()) { const h = S.hist[c.k] ||= []; h.push(c.v()); if (h.length > 220) h.shift(); if (S.stab !== 'live') continue; const cv = $('c-' + c.k); if (!cv) continue; $('v-' + c.k).textContent = `${it(h.at(-1), c.d)} ${c.u}`; const g = cv.getContext('2d'), [a, b] = c.r(), y = v => 98 - (v - a) / (b - a) * 92; g.clearRect(0, 0, 640, 104); g.strokeStyle = '#1d3532'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * 26); g.lineTo(640, i * 26); g.stroke(); } if (c.t) { g.strokeStyle = '#f2b55f'; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(0, y(c.t())); g.lineTo(640, y(c.t())); g.stroke(); g.setLineDash([]); g.fillStyle = '#f2b55f'; g.font = '20px sans-serif'; g.fillText('richiesta', 6, Math.max(20, y(c.t()) - 6)); } g.strokeStyle = '#74dcc6'; g.lineWidth = 3; g.beginPath(); h.forEach((v, i) => g.lineTo(640 - (h.length - 1 - i) * 640 / 219, y(v))); g.stroke(); }
  if (S.stab === 'live' && $('c-trim')) { const g = $('c-trim').getContext('2d'), n = LAYOUTS[S.kind].n; g.clearRect(0, 0, 640, 150); g.strokeStyle = '#2c4a46'; g.beginPath(); g.moveTo(0, 74); g.lineTo(640, 74); g.stroke(); g.font = '20px sans-serif'; g.textAlign = 'center'; for (let i = 1; i <= n; i++) { const v = sim.trim(i), x = (i - .5) * 640 / n; g.fillStyle = '#74dcc6'; g.fillRect(x - 24, Math.min(74, 74 - v * 2.4), 48, Math.abs(v * 2.4)); g.fillStyle = '#9fc0ba'; g.fillText(`${i}: ${v > 0 ? '+' : ''}${it(v)}%`, x, 146); } }
  if (S.stab === 'wave') {
    const g = $('wave').getContext('2d'), W = 680; g.clearRect(0, 0, W, 330); g.font = '20px sans-serif'; g.lineWidth = 2.5; const on = sim.rpm > 60, ph = on ? sim.phase : 0, X = d => d / 720 * W;
    g.fillStyle = '#9fc0ba'; g.fillText('Sensore albero motore (dente mancante a ogni giro)', 8, 24); g.fillText('Sensore albero a camme', 8, 174);
    if (on) { g.strokeStyle = '#74dcc6'; g.beginPath(); for (let d = 0; d <= 720; d += 1) { const t = d % 360, v = t > 342 ? 0 : Math.floor(t / 6) % 2 === 0 ? 1 : 0; g.lineTo(X(d), 124 - v * 78); } g.stroke();
      const cam = d => [[60, 150], [240, 280], [420, 510], [600, 640]].some(([a, b]) => d >= a && d < b) ? 1 : 0; g.setLineDash([7, 7]); g.strokeStyle = '#8fa8a4'; g.beginPath(); for (let d = 0; d <= 720; d++) g.lineTo(X(d), 292 - cam(d) * 86); g.stroke(); g.setLineDash([]); g.strokeStyle = '#f2b55f'; g.beginPath(); for (let d = 0; d <= 720; d += .5) g.lineTo(X(d), 292 - cam((d - ph + 720) % 720) * 86); g.stroke(); }
    $('waveTxt').textContent = on ? `Tratteggiato: posizione corretta. Sfasamento misurato: ${it(Math.abs(ph), 1)}° di manovella.` : 'Avvia il motore per vedere i segnali.';
  }
}

/* ---------- diagnosi ---------- */
function drawDots() { const al = allFaults(); $('score').textContent = `${al.filter(f => S.solved.includes(f.id)).length} su ${al.length}`; $('dots').innerHTML = al.map((f, i) => `<i class="${S.solved.includes(f.id) ? 'on' : ''}" title="Caso ${i + 1}">${i + 1}</i>`).join(''); }
const eur = v => v.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €', limit = () => fault ? Math.round(quote(fault.id).minutes * 60 * S.slack) : 0;
const evidence = () => Object.values(S.reads).some(r => !r.ok) || S.ev || !Object.values(fault.readings).some(r => !r.ok) && S.scan;
const parseEur = t => parseFloat(String(t).replace(/[€\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
const partsRows = q => q.parts.map(([n, p]) => `<tr><td>${n}</td><td>${eur(p)}</td></tr>`).join('');
const explain = () => `<p>${fault.explanation}</p><p><b>Intervento:</b> ${fault.intervention}</p>`;
function quoteFull() { const q = quote(fault.id, S.rate); return `<h2>Preventivo</h2><table class="quote"><tbody>${partsRows(q)}<tr><td>Manodopera: ${it(q.hours, 1)} ore a ${S.rate} €</td><td>${eur(q.man)}</td></tr><tr><td>Imponibile</td><td>${eur(q.net)}</td></tr><tr><td>IVA ${IVA}%</td><td>${eur(q.iva)}</td></tr><tr class="tot"><td>Totale</td><td>${eur(q.tot)}</td></tr></tbody></table><p class="empty">Tempi e prezzi sono esempi didattici.</p>`; }
function solution(ok) { const b = $('fb'); S.over = true; $('confirm').disabled = true; b.hidden = false; b.className = ok ? 'good' : 'bad'; b.innerHTML = `<b>${ok ? 'Diagnosi corretta' : 'Il guasto era: ' + fault.label}</b>${explain()}`; $('report').hidden = false; $('report').innerHTML = quoteFull(); }
/* Verifica: una sola consegna, poi preventivo e scheda finale */
function deliver(v) {
  const t = Math.round((Date.now() - S.t0) / 1000), lim = limit(), ok = v === fault.id, ev = evidence(), nr = Object.keys(S.reads).length, q = quote(fault.id, S.rate); S.over = true; $('confirm').disabled = $('diag').disabled = true;
  const pts = { dia: ok ? 50 : 0, met: Math.max(0, (ev ? 15 : 0) + (nr >= 3 ? 10 : nr * 3) - 3 * S.safeErr), tem: ok ? !lim ? 15 : Math.round(15 * Math.max(0, Math.min(1, 2 - t / lim))) : 0, pre: 0 }, given = $('diag').selectedOptions[0].textContent; const b = $('fb'); b.hidden = false; b.className = ''; b.innerHTML = '<b>Diagnosi consegnata</b><p>Ora compila il preventivo per la riparazione.</p>';
  const r = $('report'); r.hidden = false; r.innerHTML = `<h2>Preventivo: ${fault.label}</h2><table class="quote"><tbody>${partsRows(q)}<tr><td>Tempo di riparazione</td><td>${it(q.hours, 1)} ore</td></tr><tr><td>Costo orario</td><td>${eur(S.rate)}</td></tr><tr><td>IVA</td><td>${IVA}%</td></tr></tbody></table><label class="col">Manodopera, senza IVA (€)<input id="qMan" inputmode="decimal" autocomplete="off"></label><label class="col">Totale da pagare, IVA inclusa (€)<input id="qTot" inputmode="decimal" autocomplete="off"></label><button id="qOk" class="main">Consegna preventivo</button>`;
  $('qOk').onclick = () => { const a = parseEur($('qMan').value), z = parseEur($('qTot').value), g1 = Math.abs(a - q.man) < 1, g2 = Math.abs(z - q.tot) < 1; pts.pre = (g1 ? 4 : 0) + (g2 ? 6 : 0); card(ok, given, pts, t, lim, ev, nr); };
  r.scrollIntoView({ block: 'nearest' }); if (ok && !S.solved.includes(v)) { S.solved.push(v); store.set({ solved: S.solved }); drawDots(); }
}
function card(ok, given, p, t, lim, ev, nr) {
  const tot = p.dia + p.met + p.tem + p.pre, mm = v => `${Math.floor(v / 60)} min ${v % 60} s`, title = `${$('mod').selectedOptions[0].textContent}, caso ${PRE[S.mod]}${allFaults().findIndex(f => f.id === fault.id) + 1}`;
  const rows = [['Diagnosi', p.dia, 50, ok ? 'corretta' : `indicata: ${given}`], ['Metodo', p.met, 25, `${nr} misure, ${ev ? 'anomalia trovata' : 'anomalia non misurata'}${S.safeErr ? `, ${S.safeErr} errori di sicurezza` : ''}`], ['Tempo', p.tem, 15, mm(t) + (lim ? ` su ${mm(lim)}` : '') + (ok ? '' : ', vale solo se la diagnosi è giusta')], ['Preventivo', p.pre, 10, p.pre === 10 ? 'corretto' : p.pre ? 'in parte corretto' : 'da rivedere']];
  const b = $('fb'); b.className = ok ? 'good' : 'bad'; b.innerHTML = `<b>${ok ? 'Diagnosi corretta' : 'Il guasto era: ' + fault.label}</b>${explain()}`;
  $('report').innerHTML = `<h2>Scheda della verifica</h2><p class="mark-big">${tot} su 100 <span>voto indicativo ${it(tot / 10, 1)}</span></p><table class="quote"><tbody>${rows.map(([n, v, m, d]) => `<tr><td>${n}<small>${d}</small></td><td>${v} / ${m}</td></tr>`).join('')}</tbody></table><label class="col">Nome e classe<input id="who" autocomplete="off"></label><button id="cp" class="main">Copia scheda</button>${quoteFull()}`;
  $('cp').onclick = () => copy([`Verifica: ${title}`, `Studente: ${$('who').value || '-'}`, ...(given?.try > 1 ? [`Attenzione: prova aperta ${given.try} volte`] : []), `Data: ${new Date().toLocaleString('it-IT')}`, `Guasto: ${fault.label}`, ...rows.map(([n, v, m, d]) => `${n}: ${v}/${m} (${d})`), `Totale: ${tot}/100, voto indicativo ${it(tot / 10, 1)}`].join('\n'), $('cp'));
}
async function copy(t, b) { const old = b.textContent; try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } b.textContent = 'Copiato'; setTimeout(() => b.textContent = old, 1500); }
$('confirm').onclick = () => {
  const v = $('diag').value, b = $('fb'); if (!v) { b.hidden = false; b.className = ''; b.textContent = 'Scegli prima una causa dall\'elenco.'; return; }
  if (S.play) return S.play(v); if (S.mode === 'exam') return deliver(v);
  if (FULL() && svc.phase() !== 1) return svc.gate() && openTab('svc'); if (FULL() && v === fault.id) { b.hidden = true; $('confirm').disabled = true; return svc.found(true); }
  if (v === fault.id) { if (!S.solved.includes(v)) { S.solved.push(v); store.set({ solved: S.solved }); } drawDots(); return solution(true); }
  S.tries++; svc.miss(); b.hidden = false; b.className = 'bad'; b.innerHTML = `<b>Non è questo il guasto</b><p>${fault.hint}</p>${S.tries > 1 ? '<button>Mostra soluzione</button>' : ''}`; const q = b.querySelector('button'); if (q) q.onclick = () => { if (FULL()) { b.hidden = true; $('confirm').disabled = true; svc.found(false); } else solution(false); };
};

/* ---------- sfida in classe ---------- */
const MODS = { engine: 'Motore', gear: 'Cambio', brakes: 'Freni', susp: 'Sospensioni', exhaust: 'Scarico', cabin: 'Abitacolo', fluids: 'Circuiti', feed: 'Iniezione e turbo', elec: 'Avviamento e ricarica', hv: 'Ibrido ed elettrico', emis: 'EGR e AdBlue', trans: 'Differenziale e trazione', net: 'Luci, airbag e reti', care: 'Accensione, assetto e tagliando' };
function pool(mods) {                          // tutte le domande possibili nei sistemi scelti
  const o = [], rnd = a => a[Math.floor(Math.random() * a.length)], put = (mod, f, c) => o.push({ id: f.id, mod, label: f.label, text: f.caseText, why: f.explanation, minutes: quote(f.id).minutes, kind: 'i4', diesel: false, ...c });
  for (const m of mods) if (m === 'engine') engFaults.forEach(f => put(m, f, { kind: rnd(['i3', 'i4', 'v6']), diesel: f.fuel === 'diesel' || Math.random() < .4 })); else if (m === 'gear') gearFaults.forEach(f => put(m, f, { box: rnd(f.kinds) })); else CF[m].forEach(f => { const k = rnd(f.kinds); put(m, f, m === 'exhaust' ? { diesel: k === 'd' } : { ck: k }); }); return o;
}
const CONF = q => ({ mod: q.mod, kind: q.kind, diesel: q.diesel, ...(q.box ? { box: q.box } : {}), ...(q.ck ? { ck: { ...S.ck, [q.mod]: q.ck } } : {}) });
// il docente prepara il caso completo; agli studenti arriva solo ciò che serve a simularlo
function prepare(q) {
  const old = { mod: S.mod, kind: S.kind, diesel: S.diesel, box: S.box, ck: S.ck }; Object.assign(S, CONF(q)); let full; try { full = build(allFaults().find(f => f.id === q.id)); } finally { Object.assign(S, old); }
  const readings = {}, cut = r => { const o = { value: r.value }; if (isNaN(parseFloat(r.value))) o.ok = r.ok; if (r.wet) o.wet = { value: r.wet.value }; return o; }; for (const [k, r] of Object.entries(full.readings)) readings[k] = cut(r);
  const pub = { readings }; for (const k of ['caseText', 'sim', 'snd', 'dtc', 'freeze', 'lamp', 'smoke', 'cyl', 'fuel']) if (full[k] !== undefined) pub[k] = full[k];
  return { bad: Object.keys(full.readings).filter(k => !full.readings[k].ok), pub: JSON.parse(JSON.stringify(pub)), conf: { mod: q.mod, kind: q.kind, diesel: q.diesel, box: q.box, ck: q.ck } };
}
function syncSelects() { $('mod').value = S.mod; $('kind').value = S.kind; $('fuel').value = S.diesel ? 'd' : 'b'; }
const sfida = initChallenge({
  MODS, pool, copy, pause: v => { S.pause = v; if (v) { sim?.stop(); sound.node?.port.postMessage({ rpm: 0, gain: 0 }); } }, info: () => fault,
  prepare, quote, eur, parseEur, rate: () => S.rate, measured: () => ({ m: Object.keys(S.reads), scan: S.scan, se: S.safeErr }),
  play(conf, pub, answer) { S.play = answer; document.body.classList.remove('lez'); document.body.classList.add('play', 'exam'); Object.assign(S, CONF(conf)); syncSelects(); fillCases(); newCase(null, pub); document.querySelector('[data-t=tools]').click(); },
  chosen: () => $('diag').selectedOptions[0]?.textContent || '',
  feedback(cls, html, lock) { const b = $('fb'); b.hidden = false; b.className = cls; b.innerHTML = html; $('confirm').disabled = $('diag').disabled = lock; document.querySelector('[data-t=diag]').click(); },
  unlock() { $('confirm').disabled = $('diag').disabled = false; },
  teacher: () => role === 'doc', leave() { S.play = null; document.body.classList.remove('play'); examUi(); newCase(); }
});

/* ---------- intervento completo ---------- */
// dopo la riparazione il veicolo torna sano: le misure ripetute danno valori nella norma
function heal() {
  const b = allFaults().find(f => f.id === fault.id), old = fault, h = build({ ...b, id: 'sano', over: {}, overrides: {}, sim: {}, snd: {}, lamp: undefined, smoke: undefined }); for (const k of ['id', 'caseText', 'explanation', 'intervention', 'dtc', 'freeze', 'cyl']) h[k] = old[k]; for (const r of Object.values(h.readings)) if (r.wet) r.wet.ok = true;
  const o = sim; fault = h; sim = newSim(h); for (const k of ['plug', 'auxOff']) if (o[k] !== undefined) sim[k] = o[k]; Object.assign(S, { fixed: true, reads: {}, cleared: 0, hist: {} }); drawReads(); drawScan(); drawShift(); drawIgn(); marks(); sound.tick?.();
}
svc = initService({
  el: $, side: document.querySelector('.side'), on: FULL, fault: () => fault, unit: U, mod: () => S.mod, kind: kindOf, pname, hint, view: setView, heal, copy, it, eur, iva: IVA, partsRows, parse: parseEur, evidence, flash, tab: t => openTab(t), rate: () => S.rate, quote: id => quote(id, S.rate), chainLen: id => chain(id).length,
  noEcu: () => G() && S.box === 'manual' || S.mod === 'susp' || TR() && !AWD() || cr('align'), state: () => ({ reads: S.reads, cleared: S.cleared > 0, safe: S.safe.size > 0, isSafe: HM() && isSafe(), safeErr: S.safeErr, running: !!sim.running }), stopped: () => !sim.running && !sim.cranking && !(sim.rpm > 0),
  work: fn => canWork(fn) && fn(), strip: id => runQueue(chain(id), true), mount: () => canWork(() => {}) && $('allOn').click(), click: () => sound.start?.(), pickTool(k) { const t = TOOLS().find(x => x.re.test(k)); openTab('tools'); if (t && S.tool !== t.id) selectTool(t.id); }, start() { if (sim.noInj) { sim.noInj = false; drawShift(); hint('Iniezione ricollegata: ora il motore può partire.'); } if (!sim.running) ignition(true); },
  runText: () => cr('align') ? 'Prova l\'auto su strada, in rettilineo' : ES() && sim.noInj ? 'Ricollega l\'iniezione, avvia e fai girare il motore qualche secondo' : HM() ? 'Accendi l\'auto e controlla che resti in READY' : QU() ? 'Accendi il quadro e prova i comandi' : 'Avvia il motore e fallo girare qualche secondo', again: () => newCase(), solved(id) { if (!S.solved.includes(id)) { S.solved.push(id); store.set({ solved: S.solved }); drawDots(); } }, title: () => `${MODS[S.mod]}, caso ${PRE[S.mod]}${allFaults().findIndex(f => f.id === fault.id) + 1}`
});

/* ---------- segnalazioni: arrivano da sole nel foglio Google, schede Lezioni e Verifiche ---------- */
const inProva = () => sfida.dentro() || !!S.play || !!given || S.mode === 'exam';
const segna = creaSegnalazioni({
  copia: copy, docente: () => role === 'doc', verifica: inProva,
  // la soluzione non compare mai: in una prova il caso ha una sigla che non dice qual è il guasto
  punto() {
    const z = LEZ() && lez.aperta(), prova = inProva(), i = !prova && !z && fault.id !== undefined ? allFaults().findIndex(f => f.id === fault.id) + 1 : 0, M = SIGLE_SIM[S.mod], sel = [...$('sel').children].find(b => b.getAttribute('aria-pressed') === 'true'), val = x => $(x)?.value?.trim() || '', attesa = sfida.dentro() && !S.play && !$('qM'), aperto = !$('report').hidden, fase = z ? (z.corsa ? 'prova' : z.fase) : '', np = z ? Math.min(z.k + 1, z.L.passi.length) : 0;
    const nomeFase = FULL() ? document.querySelector('#t-svc [aria-current]')?.textContent || '' : aperto ? 'scheda' : $('qOk') || $('qM') ? 'preventivo' : 'diagnosi';
    return {
      caso: z ? sigla(SIGLE_LEZ[z.L.arg], 'L' + String(z.L.n).padStart(3, '0'), ['', 'facile', 'media', 'difficile'][z.L.liv], ['osserva', 'prova'].includes(fase) && 'prova' + np, fase) : LEZ() ? 'LEZIONI-ELENCO' : attesa ? 'STANZA-ATTESA' : prova ? sigla(M, 'V' + impronta(S.mod + kindOf() + fault.caseText), sfida.dentro() ? 'stanza' : given ? 'link' : 'verifica', nomeFase) : sigla(M, 'G' + String(i).padStart(3, '0'), FULL() ? 'intervento' : 'allenamento', nomeFase),
      dove: { Impianto: MODS[S.mod] + (KINDS[S.mod] ? ', ' + KINDS[S.mod][kindOf()] : ''), Modalità: z || LEZ() ? 'Lezioni' : sfida.dentro() ? 'Stanza' : given ? 'Prova con link' : $('mode').selectedOptions[0]?.textContent, Lezione: z ? `${z.L.n}. ${z.L.titolo}, prova ${np} di ${z.L.passi.length}, ${fase}` : undefined, Domanda: sfida.dentro() ? sfida.domanda() : undefined, Fase: z || LEZ() ? undefined : nomeFase, 'Segnalazione del cliente': z || LEZ() || attesa ? undefined : fault.caseText },
      parametri: { Motore: LAYOUTS[S.kind].name + (S.diesel ? ', diesel' : ', benzina'), Stato: `${sim.running ? 'acceso' : 'spento'}${sel ? ', ' + sel.textContent : ''}, acceleratore ${Math.round((sim.throttle || 0) * 100)}%${sim.pedal ? `, pedale ${Math.round(sim.pedal * 100)}%` : ''}`, Codici: S.scan ? codes().map(d => d.code).join(', ') || 'nessuno' : 'scanner non collegato', Smontati: [...U().off].map(x => step(x)?.name).filter(Boolean).join(', ') || 'nessuno', Strumento: TOOLS().find(t => t.id === S.tool)?.name || 'nessuno', Vista: S.view, 'Tempo sul caso': $('timer')?.textContent },
      valori: { Misure: Object.values(S.reads).map(r => `${pname(r.id)}: ${r.value}`).join('; ') || 'nessuna', 'Diagnosi scelta': $('diag').value ? $('diag').selectedOptions[0].textContent : 'nessuna', 'Manodopera scritta': val('qMan') || val('qM') || val('sMan'), 'Totale scritto': val('qTot') || val('qT') || val('sTot'), Prove: z ? z.runs.map((r, k) => r && `${k + 1}) ${r._c}: ${Object.entries(r).filter(([q]) => q[0] !== '_').map(([q, v]) => `${q} ${v}`).join(', ')}`).filter(Boolean).join('; ') : undefined, Risposte: z ? Object.values(z.risposte).filter(Boolean).join(' / ') : undefined },
      scelte: z ? z.diario.slice(-10).map(([t, x]) => `${new Date(t).toLocaleTimeString('it-IT')} ${x}`) : []
    };
  }
});

/* ---------- lezioni ---------- */
function autoLezione(a, titolo) {              // porta in officina l'auto chiesta dalla lezione, a posto o con il guasto indicato
  S.mod = a.m; if (a.k) { if (a.m === 'gear') S.box = a.k; else S.ck[a.m] = a.k; } if (a.mot) S.kind = a.mot; if (a.alim) S.diesel = a.alim === 'd'; syncSelects(); fillCases();
  const all = allFaults(), b = all.find(f => f.id === a.f), x = list()[0] || all[0], f = build(b || { ...x, id: 'sano', label: 'Auto a posto', over: {}, overrides: {}, sim: {}, snd: {}, dtc: [], lamp: undefined, smoke: undefined, cyl: 0 }); if (!b) { f.dtc = []; for (const r of Object.values(f.readings)) if (r.wet) r.wet.ok = true; } f.caseText = titolo; newCase(null, f); $('diag').value = ''; rimonta();
}
function rimonta() { S.queue = []; const u = U(); for (const id of [...u.off].reverse()) u.setOff(id, false); if (E()) u.setOff('cover', false); parts(); marks(); }   // una lezione comincia sempre con l'auto montata
const nomeAutoLez = a => { const K = KINDS[a.m], P = [K ? K[a.k] : LAYOUTS[a.mot || S.kind].name, a.alim ? (a.alim === 'd' ? 'diesel' : 'benzina') : ''].filter(Boolean).join(', '), f = a.f !== 'sano' && (CF[a.m] || (a.m === 'gear' ? gearFaults : engFaults)).find(x => x.id === a.f); return `${P}, ${f ? 'con un guasto: ' + f.label[0].toLowerCase() + f.label.slice(1) : 'auto a posto'}`; };
lez = creaLezioni({
  el: $, side: document.querySelector('.side'), sim: () => sim, caso: () => fault, unit: U, hint, copia: copy, apriTab: t => openTab(t), porta: autoLezione, nomeAuto: nomeAutoLez, cilindri: () => LAYOUTS[S.kind].n, docente: () => role === 'doc', lampeggia: flash, aggiorna: () => gearTick(),
  testoAccendi: () => cr('align') ? 'Prova su strada' : HM() ? 'Accendi auto' : QU() ? 'Accendi quadro' : 'Avvia motore', accendi: x => { if (x && (U().off.size || E() && !U().st.cover)) rimonta(); ignition(x); }, testoSel: x => [...$('sel').children].find(b => b.dataset.g === String(x))?.textContent || x, selAttivo: x => { gearTick(); return [...$('sel').children].find(b => b.dataset.g === String(x))?.getAttribute('aria-pressed') === 'true'; }, scegli: x => { const b = [...$('sel').children].find(q => q.dataset.g === String(x)); if (b && !(gearTick(), b.getAttribute('aria-pressed') === 'true')) b.click(); },
  gas: x => { sim.throttle = x / 100; $('thr').value = x; }, testoPed: () => $('cluLab').textContent.replace(/ \(.*\)/, ''), pedale: x => { $('clu').value = x; $('clu').oninput({ target: $('clu') }); }, nomePezzo: x => step(x)?.name || x, smonta: x => runQueue(chain(x), true), nomeMisura: m => pname(m), strumento: m => TOOLS().find(t => t.re.test(m))?.name, letture: () => S.reads,
  leggiSubito(m) { if (fault.readings[m]) { S.reads[m] = { ...fault.readings[m], id: m }; drawReads(); marks(); } }, pulisci() { S.reads = {}; drawReads(); marks(); }, prendi(m) { const t = TOOLS().find(x => x.re.test(m)); openTab('tools'); setView('bench'); if (t && S.tool !== t.id) selectTool(t.id); hint(`Clicca il punto arancione: ${pname(m)}.`); },
  dopo() { sim.throttle = 0; $('thr').value = 0; if (sim.pedal !== undefined) { sim.pedal = 0; if (!$('cluRow').hidden) $('clu').value = 0; } drawIgn(); }, link(n) { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('lezione', n); return u.href; },
  segnala: () => segna.apri(), titolo: t => { $('caseText').textContent = t || 'Scegli una lezione dal riquadro a destra.'; document.querySelector('.job-h b').textContent = 'Lezione'; }, vista: () => setView('bench'),
  // la misura si fa davvero: il programma preme al posto dello studente i pulsanti che i messaggi propongono, e racconta ogni passaggio
  inizioMisura(m) { const t = TOOLS().find(x => x.re.test(m)); if (sim.throttle) { sim.throttle = 0; $('thr').value = 0; } if (t && S.tool !== t.id) selectTool(t.id); },
  guidaMisura(m) { if (S.queue?.length) return {}; const h = $('hint'); h.hidden = true; measure(m); if (S.reads[m]) return { fatto: true }; if (h.hidden) return {}; const t = h.firstElementChild.textContent, b = h.lastElementChild; if (b.hidden) return { testo: t }; const f = b.textContent; b.click(); return { testo: `${t} Fatto: ${f[0].toLowerCase() + f.slice(1)}.` }; }
});

/* ---------- vista docente, vista studente, prova assegnata con un link ---------- */
// REGOLA: l'area docente esiste solo se l'indirizzo contiene ?docente. Mai nei link di prove e stanze, che aprono sempre la vista studente.
const QS = new URLSearchParams(location.search), DOC = QS.has('docente') && !QS.has('prova') && !QS.has('sfida') && !QS.has('lezione');
let role = 'stu', given = null;
function setRole(r, keep = true) { if (!DOC) { r = 'stu'; keep = false; } $('role').hidden = !DOC; role = r; document.body.classList.toggle('stu', r === 'stu'); $('mode').innerHTML = `<option value="guided">Allenamento guidato</option><option value="full">Intervento completo</option><option value="lez">Lezioni</option>${r === 'stu' && !given ? '' : '<option value="exam">Verifica</option>'}`; $('mode').value = S.mode; if (keep) store.set({ role: r }); $('role').textContent = r === 'stu' ? 'Torna alla vista docente' : 'Vedi come uno studente'; $('chOpen').textContent = r === 'stu' ? 'Entra con un codice' : 'Stanza: verifica o sfida'; if (r === 'stu' && !given && S.mode === 'exam') { S.mode = $('mode').value = 'guided'; examUi(); } }
$('role').onclick = () => { if (DOC) setRole(role === 'stu' ? 'doc' : 'stu'); newCase(); };
function readTask() {                          // ?prova=... contiene le scelte fatte dal docente
  try {
    const t = new URLSearchParams(location.search).get('prova'); if (!t) return null; const o = JSON.parse(atob(t.replace(/-/g, '+').replace(/_/g, '/'))); if (!MODS[o.m]) return null; S.mod = o.m; if (o.k && KINDS[o.m]?.[o.k]) { if (o.m === 'gear') S.box = o.k; else S.ck = { ...S.ck, [o.m]: o.k }; } if (LAYOUTS[o.e]) S.kind = o.e; S.diesel = !!o.d; S.mode = ['guided', 'exam', 'full'][+o.x] || 'guided'; S.slack = +o.t || 0; S.rate = +o.r || RATE; const n = Math.floor(+o.n) || 0; o.id = list().find(f => f.id === allFaults()[n - 1]?.id)?.id; o.key = 'p' + t.slice(-24); return o;
  } catch { return null; }
}
function countTry() { if (!given) return; let n = 1; try { n = (+localStorage.getItem(given.key) || 0) + 1; localStorage.setItem(given.key, n); } catch {} given.try = n; }
$('mkLink').onclick = () => { const i = $('caseSel').value, o = { m: S.mod, k: KINDS[S.mod] ? kindOf() : '', e: S.kind, d: S.diesel ? 1 : 0, n: i ? allFaults().findIndex(f => f.id === i) + 1 : 0, x: { exam: 1, full: 2 }[S.mode] || 0, t: S.slack, r: S.rate }, u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('prova', btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')); copy(u.href, $('mkLink')); $('linkTxt').hidden = false; $('linkTxt').textContent = `${/claude/.test(location.hostname) ? 'Attenzione: il link funziona solo se lo crei dal sito GitHub. ' : ''}Chi apre il link trova: ${MODS[S.mod].toLowerCase()}, ${i ? 'lo stesso guasto per tutti' : 'un guasto a sorpresa, diverso per ognuno'}, modalità ${$('mode').selectedOptions[0].textContent}. Non può cambiare le scelte.`; };

/* ---------- collegamenti ---------- */
function drawTools() { $('tools').innerHTML = TOOLS().map(t => `<button data-id="${t.id}" aria-pressed="false"><b>${t.name}</b><small>${t.use}</small></button>`).join(''); }
$('tools').onclick = e => { const b = e.target.closest('button'); if (b) selectTool(S.tool === b.dataset.id ? null : b.dataset.id); };
$('hvBox').onclick = e => { const h = e.target.dataset.h; if (h) safeStep(h); else if (e.target.id === 'hvBack') restoreHv(); };
$('views').onclick = e => e.target.dataset.v && setView(e.target.dataset.v);
$('bayCover').onclick = () => togglePart('cover');
$('mod').onchange = e => { S.mod = e.target.value; store.set({ mod: S.mod }); fillCases(); newCase(); };
$('box').onchange = e => { if (G()) S.box = e.target.value; else S.ck[S.mod] = e.target.value; store.set({ box: S.box, ck: S.ck }); fillCases(); newCase(); };
$('rate').onchange = e => { S.rate = Math.max(1, +e.target.value || RATE); e.target.value = S.rate; store.set({ rate: S.rate }); }; $('slack').onchange = e => { S.slack = +e.target.value; store.set({ slack: S.slack }); };
$('ign').onclick = () => ignition(!sim.running && !sim.cranking); $('thr').oninput = e => sim.throttle = e.target.value / 100;
$('snd').onclick = () => { sound.on = !sound.on; $('snd').textContent = sound.on ? 'Audio attivo' : 'Audio spento'; $('snd').setAttribute('aria-pressed', sound.on); };
function openTab(t) { document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); for (const k of ['lez', 'svc', 'tools', 'scan', 'diag']) $('t-' + k).hidden = k !== t; }
document.querySelector('.tabs').onclick = e => { const t = e.target.dataset.t; if (t) openTab(t); };
$('scOn').onclick = () => { if (!svc.gate()) return; S.scan = true; drawScan(); }; $('scTabs').onclick = e => { if (e.target.dataset.s) { S.stab = e.target.dataset.s; drawScan(); } };
$('newCase').onclick = () => newCase($('caseSel').value); $('caseSel').onchange = e => newCase(e.target.value);
$('kind').onchange = e => { S.kind = e.target.value; store.set({ kind: S.kind }); newCase($('caseSel').value); };
$('fuel').onchange = e => { S.diesel = e.target.value === 'd'; store.set({ diesel: S.diesel }); fillCases(); newCase(); };
$('mode').onchange = e => { S.mode = e.target.value; store.set({ mode: S.mode }); examUi(); if (LEZ()) { lez.chiudi(); lez.disegna(true); openTab('lez'); } else { openTab('tools'); newCase($('caseSel').value); } };
function examUi() { const x = S.mode === 'exam'; document.body.classList.toggle('exam', x); $('confirm').textContent = x ? 'Consegna diagnosi' : 'Conferma diagnosi'; $('slackRow').hidden = !x; const z = S.mode === 'lez'; document.body.classList.toggle('lez', z); $('tabLez').hidden = !z; }
const cv = $('scene'); let down = null, movT = 0;
cv.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
cv.addEventListener('pointermove', e => { if (e.buttons || performance.now() - movT < 70 || !scene) return; movT = performance.now(); const id = scene.pick(e.clientX, e.clientY); scene.highlight(partInfo[id] ? id : null); S.hot = id; cv.style.cursor = partInfo[id] ? 'pointer' : 'grab'; cv.title = partInfo[id]?.[0] || ''; });
cv.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const id = scene.pick(e.clientX, e.clientY), i = partInfo[id]; if (id === 'climate' && cab('clima')) flash('shift'); if (id === 'hood' && S.view === 'car' && S.mod !== 'susp' && S.mod !== 'exhaust') return setView('bay'); $('info').hidden = !i; if (i) { $('info').firstElementChild.textContent = i[0]; $('info').lastElementChild.textContent = i[1]; } });

/* ---------- avvio ---------- */
let last = 0; function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; requestAnimationFrame(frame);
  if (S.pause) return; pedals(dt); sim.neutral = still(); sim.step(dt); queueTick(dt); safeTick(dt); gearTick(); svc.tick(dt); if (LEZ()) lez.tick(dt); scene.update(sim, dt, fault); placeMarks(); dash(dt); live(dt); sound.update(sim, fault, LAYOUTS[HM() ? 'i4' : S.kind].order, S.view);
}
try {
  $('mod').value = S.mod; $('kind').value = S.kind; $('fuel').value = S.diesel ? 'd' : 'b'; $('mode').value = S.mode; $('rate').value = S.rate; $('slack').value = S.slack; examUi();
  await new Promise(r => setTimeout(r, 30)); scene = new Scene3D(cv); if (QS.has('lezione')) S.mode = 'lez'; else if (S.mode === 'lez' && QS.has('sfida')) S.mode = 'guided'; given = readTask(); if (given) { syncSelects(); $('mode').value = S.mode; examUi(); document.body.classList.add('given'); countTry(); } setRole('doc'); fillCases(); newCase(given?.id); drawDots(); scene.jump('car'); examUi(); if (LEZ()) { lez.disegna(true); openTab('lez'); if (QS.get('lezione')) lez.apri(+QS.get('lezione')); } $('load').hidden = true; requestAnimationFrame(frame); sfida.auto();
  if (new URLSearchParams(location.search).has('test')) window.banco = { S, svc, lez, setView, get sim() { return sim; }, get fault() { return fault; }, scene, newCase, measure, pool, quote, ignition, togglePart, selectTool };
} catch (e) { console.error(e); $('load').textContent = 'Questo computer non riesce a mostrare la grafica 3D. Prova con Chrome, Edge o Safari aggiornati e controlla che l\'accelerazione grafica sia attiva.'; }
