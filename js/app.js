import { faults, decoys, partInfo } from './faults.js';
import { LAYOUTS } from './engine3d.js';
import { available, makeCase } from './cases.js';
import { EngineSim, TIME_ACCEL } from './sim.js';
import { Scene3D } from './scene3d.js';
import { Sound } from './sound.js';
import { Vector3 } from 'three';

const $ = id => document.getElementById(id), it = (v, d = 0) => v.toFixed(d).replace('.', ',');
const KEY = 'banco_v3';
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...this.get(), ...o })); } catch {} } };
const saved = store.get();
const S = { kind: LAYOUTS[saved.kind] ? saved.kind : 'i4', diesel: !!saved.diesel, mode: saved.mode === 'exam' ? 'exam' : 'guided', solved: saved.solved || [], view: 'car', tool: null, reads: {}, scan: false, stab: 'dtc', cleared: 0, tries: 0, t0: Date.now(), over: false };
let scene, sim, fault; const sound = new Sound();

const TOOLS = [
  { id: 'spessimetro', name: 'Spessimetro', use: 'Gioco valvole', re: /^valve/ },
  { id: 'compressimetro', name: 'Compressimetro', use: 'Compressione nei cilindri', re: /^sparkplug/ },
  { id: 'manometro', name: 'Manometro olio', use: 'Pressione olio al minimo, a motore caldo', re: /^oil/ },
  { id: 'comparatore', name: 'Comparatore', use: 'Planarità testata, gioco assiale albero', re: /^(head|crank)/ }
];
const pname = p => p === 'oil-pressure' ? 'Pressione olio' : p === 'head-flatness' ? 'Planarità testata' : p === 'crank-axial' ? 'Gioco assiale albero' : (p[0] === 'v' ? 'Gioco valvole cil. ' : 'Compressione cil. ') + p.split('-')[1];

/* ---------- caso ---------- */
function newCase(id) {
  const list = available(S.diesel); let f = faults.find(x => x.id === id && list.includes(x));
  if (!f) { const pool = list.filter(x => x.id !== fault?.id); f = pool[Math.floor(Math.random() * pool.length)]; }
  fault = makeCase(f, S.kind, S.diesel); sim = new EngineSim(fault);
  Object.assign(S, { reads: {}, scan: false, stab: 'dtc', cleared: 0, tries: 0, t0: Date.now(), over: false, hist: {} });
  scene.setEngine(S.kind, S.diesel); scene.engine.set({ cover: true, head: true, section: false });
  $('caseText').textContent = fault.caseText; $('engTag').textContent = `${LAYOUTS[S.kind].name}, ${S.diesel ? 'diesel' : 'benzina'}`;
  $('fb').hidden = $('instr').hidden = true; $('diag').value = ''; $('thr').value = 0; $('confirm').disabled = false; hint(); selectTool(null); setView('car'); drawReads(); drawScan(); drawRefs(); drawIgn(); marks();
}
function fillCases() {
  const l = available(S.diesel); $('caseSel').innerHTML = '<option value="">A sorpresa</option>' + l.map(f => `<option value="${f.id}">Caso ${faults.indexOf(f) + 1}</option>`).join('');
  const all = [...l, ...decoys].map(f => [f.id, f.label]).sort((a, b) => a[1].localeCompare(b[1], 'it')); $('diag').innerHTML = '<option value="">Scegli una causa</option>' + all.map(([i, t]) => `<option value="${i}">${t}</option>`).join('');
}

/* ---------- messaggi ---------- */
let hintT; function hint(msg, label, fn) { const h = $('hint'), b = h.querySelector('button'); clearTimeout(hintT); if (!msg) { h.hidden = true; return; } h.hidden = false; h.firstElementChild.textContent = msg; b.hidden = !label; if (label) { b.textContent = label; b.onclick = () => { hint(); fn(); }; } hintT = setTimeout(() => hint(), label ? 12000 : 5000); }

/* ---------- viste e smontaggio ---------- */
function setView(v) {
  S.view = v; scene.setView(v); document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $('info').hidden = true; parts(); marks();
}
function parts() {
  const e = scene.engine.st, bench = S.view === 'bench'; $('parts').hidden = S.view !== 'bay' && !bench;
  for (const b of $('parts').children) { const p = b.dataset.p, on = p === 'section' ? e.section : !e[p]; b.hidden = p !== 'cover' && !bench; b.setAttribute('aria-pressed', on); b.textContent = p === 'section' ? (on ? 'Richiudi motore' : 'Seziona motore') : p === 'cover' ? (on ? 'Rimonta copritestata' : 'Smonta copritestata') : on ? 'Rimonta testata' : 'Solleva testata'; }
}
function togglePart(p) {
  const e = scene.engine.st;
  if (sim.running && (p === 'head' || S.view === 'bay')) return hint('Prima spegni il motore.', 'Spegni', () => { ignition(false); togglePart(p); });
  const o = { [p]: !e[p] }; if (p === 'head' && e.head) o.cover = false; if (p === 'cover' && !e.cover) o.head = true; scene.engine.set(o); parts(); marks();
}

/* ---------- punti di misura e zone ---------- */
let markList = [];
function marks() {
  const box = $('marks'); box.innerHTML = ''; markList = []; if (!scene.engine) return;
  const add = (cls, txt, title, at, fn, dis) => { const b = document.createElement('button'); b.className = 'mark ' + cls; b.textContent = txt; b.title = title; b.setAttribute('aria-label', title); b.disabled = !!dis; if (fn) b.onclick = fn; if (dis) b.classList.add('off'); box.append(b); markList.push({ b, at, zone: cls.includes('zone') }); };
  if (S.view === 'car') {
    add('zone', 'Vano motore', 'Apri il cofano', new Vector3(0, 5, 1.5), () => setView('bay'));
    [['Sottoscocca anteriore: in arrivo', [7.6, -1.9, 2.6]], ['Sottoscocca posteriore: in arrivo', [8, -1.4, -19]], ['Abitacolo: in arrivo', [6, 8.4, -13]]].forEach(([t, p]) => add('zone', t, t, new Vector3(...p), null, true));
  }
  const t = TOOLS.find(x => x.id === S.tool); if (!t || S.view === 'car' || S.view === 'tail') return;
  for (const [id, o] of Object.entries(scene.engine.pts)) if (t.re.test(id) && (S.view === 'bench' || !/^(head|crank)/.test(id))) { const n = /\d$/.test(id) ? id.slice(-1) : ''; add(S.reads[id] ? 'done' : '', n, pname(id), o, () => measure(id)); }
}
function placeMarks() { for (const m of markList) { const p = scene.project(m.at); m.b.style.visibility = p.ok ? 'visible' : 'hidden'; m.b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)${m.zone ? ' translate(-50%,-50%)' : ''}`; } }

function selectTool(id) {
  S.tool = id; document.querySelectorAll('#tools button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); marks(); if (!id) return;
  if (S.view === 'car' || S.view === 'tail') setView(id === 'comparatore' ? 'bench' : 'bay');
  if (id === 'comparatore' && S.view !== 'bench') hint('Per usare il comparatore il motore va smontato e messo al banco.', 'Vai al banco', () => setView('bench'));
  else if (id === 'spessimetro' && scene.engine.st.cover) hint('Le valvole sono sotto il copritestata.', 'Smonta copritestata', () => togglePart('cover'));
}
function measure(id) {
  const e = scene.engine.st, k = id.split('-')[0];
  if (k === 'oil') {
    if (!e.head || !sim.running) return hint('La pressione olio si misura a motore acceso.', 'Avvia motore', () => ignition(true));
    if (sim.rpm > sim.idle + 150) return hint('Rilascia l\'acceleratore: si misura al minimo.');
    if (sim.T < 80 && sim.runTime < 60) return hint(`Motore ancora freddo (${Math.round(sim.T)} °C). Aspetta che si scaldi: a freddo la pressione è più alta.`);
  } else {
    if (sim.rpm > 0) return hint('Per questa misura il motore deve essere spento.', 'Spegni', () => ignition(false));
    if (k === 'valve' && e.cover) return hint('Le valvole sono sotto il copritestata.', 'Smonta copritestata', () => togglePart('cover'));
    if (id === 'head-flatness' && e.head) return hint('Per controllare il piano, la testata va sollevata.', 'Solleva testata', () => togglePart('head'));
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
  const v = parseFloat(value.replace(',', '.')), k = id.split('-')[0], b = $('instr'); let g;
  if (k === 'valve') g = `<svg viewBox="0 0 200 110"><rect x="8" y="62" width="70" height="34" rx="6" fill="#5b6165"/>${[-26, -17, -8, 1, 10].map((a, i) => `<rect x="56" y="74" width="128" height="${7 + (i === 4 ? 3 : 0)}" rx="3" fill="${i === 4 ? '#f1d9a8' : '#c4c9cc'}" stroke="#555" transform="rotate(${a} 62 78)"/>`).join('')}<circle cx="62" cy="78" r="6" fill="#222"/><text x="122" y="102" font-size="12" fill="#1b1b1b" transform="rotate(10 62 78)" dy="-19">${value}</text></svg>`;
  else g = k === 'oil' ? dial(6, v, 'bar') : k === 'sparkplug' ? dial(S.diesel ? 40 : 20, v, 'bar') : dial(1, v, 'mm');
  b.innerHTML = `<small>${pname(id)}${note ? ', ' + note : ''}</small>${g}<b>${value}</b>`; b.hidden = false; clearTimeout(showInstr.t); showInstr.t = setTimeout(() => b.hidden = true, 7000);
}
function drawReads() {
  const l = Object.values(S.reads); $('noRead').hidden = l.length > 0; $('reads').hidden = !l.length; const es = o => `<td class="esito ${o ? 'ok' : 'ko'}">${o ? 'nella norma' : 'fuori norma'}</td>`;
  $('reads').tBodies[0].innerHTML = l.map(r => `<tr><td>${pname(r.id)}</td><td>${r.value}${/^spark/.test(r.id) && !r.wetDone ? `<button data-wet="${r.id}">Prova a umido</button>` : ''}</td>${es(r.ok)}</tr>${r.wetDone ? `<tr><td>con olio nel cilindro</td><td>${r.wet.value}</td>${es(r.wet.ok)}</tr>` : ''}`).join('');
}
$('reads').onclick = e => { const id = e.target.dataset.wet; if (!id) return; S.reads[id].wetDone = true; showInstr(id, S.reads[id].wet.value, 'a umido'); drawReads(); };
function drawRefs() { $('refs').innerHTML = [['Gioco valvole', '0,15-0,20 mm'], ['Compressione', S.diesel ? 'almeno 25 bar' : 'almeno 11,5 bar'], ['Differenza tra cilindri', 'max 10%'], ['Pressione olio al minimo, a caldo', 'almeno 1,5 bar'], ['Planarità testata', 'max 0,05 mm'], ['Gioco assiale albero', '0,07-0,30 mm'], ['Temperatura di esercizio', '87-97 °C']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); }

/* ---------- avviamento e cruscotto ---------- */
async function ignition(on) {
  if (on) { const e = scene.engine.st; if (!e.head) return hint('Rimonta la testata prima di avviare.', 'Rimonta', () => { togglePart('head'); ignition(true); }); if (!e.cover && S.view !== 'bench') return hint('Rimonta il copritestata prima di avviare: l\'olio schizzerebbe fuori.', 'Rimonta e avvia', () => { togglePart('cover'); ignition(true); }); if (sim.T < 40) hint(`Il riscaldamento del motore scorre ${TIME_ACCEL} volte più veloce del reale.`); sim.start(); sound.start(); }
  else { sim.stop(); sim.throttle = 0; $('thr').value = 0; } drawIgn();
}
function drawIgn() { const b = $('ign'); b.textContent = sim.running ? 'Spegni motore' : 'Avvia motore'; b.classList.toggle('on', sim.running); $('thr').disabled = !sim.running; }
function gauge(el, f, lab, txt, redFrom, blueTo = 0) {
  const A = x => Math.PI * (1 + x), p = (x, r) => `${60 + Math.cos(A(x)) * r} ${58 + Math.sin(A(x)) * r}`, arc = (a, b, c) => `<path d="M${p(a, 46)} A46 46 0 0 1 ${p(b, 46)}" fill="none" stroke="${c}" stroke-width="6"/>`;
  if (!el.dataset.k || el.dataset.k !== lab + redFrom) { el.dataset.k = lab + redFrom; el.innerHTML = arc(0, 1, '#565d61') + (blueTo ? arc(0, blueTo, '#5b9bd1') : '') + arc(redFrom, 1, '#e5493a') + `<line x1="60" y1="58" x2="22" y2="58" stroke="#fff" stroke-width="2.6"/><circle cx="60" cy="58" r="4" fill="#fff"/><text x="60" y="76" text-anchor="middle" font-size="13" font-weight="600" fill="#f0f1ef"></text>`; }
  el.querySelector('line').setAttribute('transform', `rotate(${Math.max(0, Math.min(1, f)) * 180} 60 58)`); el.lastElementChild.textContent = txt;
}
const codes = () => S.cleared && sim.runTime < 8 ? [] : fault.dtc;
function dash() {
  gauge($('tach'), sim.rpm / (S.diesel ? 5500 : 7500), 'giri/min', Math.round(sim.rpm / 10) * 10 + ' giri', S.diesel ? .82 : .85); gauge($('tgauge'), (sim.T - 20) / 110, 'liquido', Math.round(sim.T) + ' °C', .84, .35);
  const run = sim.running; $('lMil').className = run && codes().length ? 'y' : ''; $('lOil').className = run && sim.oil < .76 && sim.runTime > .8 ? 'r' : ''; $('lTemp').className = run && sim.T > 115 ? 'r' : '';
  const s = Math.floor((Date.now() - S.t0) / 1000); if (!S.over) { $('timer').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; $('timer').className = s >= 900 ? 'late' : ''; }
}

/* ---------- scanner ---------- */
const CH = () => [
  { k: 'rpm', n: 'Regime motore', u: 'giri/min', d: 0, r: () => { const c = sim.rpm < 60 ? 800 : Math.round(sim.rpm / 200) * 200; return [c - 200, c + 200]; }, v: () => sim.rpmNow },
  { k: 'T', n: 'Temperatura liquido', u: '°C', d: 1, r: () => [20, 135], v: () => sim.T },
  { k: 'oil', n: 'Pressione olio', u: 'bar', d: 2, r: () => [0, 5.5], v: () => sim.oil },
  { k: 'vib', n: 'Vibrazione', u: 'mm/s', d: 1, r: () => [0, Math.max(6, ...S.hist.vib || [0])], v: () => sim.vib },
  ...(S.diesel ? [{ k: 'rail', n: 'Pressione rail', u: 'bar', d: 0, r: () => [0, 1800], v: () => sim.rail, t: () => sim.railTarget }] : [])
];
function drawScan() {
  $('scOff').hidden = S.scan; $('scBody').hidden = !S.scan; $('scLed').className = S.scan ? 'on' : ''; $('scState').textContent = S.scan ? 'Collegato: centralina motore' : 'Scanner non collegato'; if (!S.scan) return;
  $('ecus').innerHTML = '<button aria-pressed="true">Motore</button>' + ['Cambio', 'ABS', 'Airbag'].map(n => `<button disabled>${n}: in arrivo</button>`).join('');
  for (const b of $('scTabs').children) b.setAttribute('aria-pressed', b.dataset.s === S.stab); for (const t of ['dtc', 'live', 'wave']) $('s-' + t).hidden = t !== S.stab;
  if (S.stab === 'dtc') { const c = codes(); S.shown = c.length; $('s-dtc').innerHTML = (c.length ? c.map(d => `<div class="dtc"><b>${d.code}</b>${d.desc}</div>`).join('') + `<details><summary>Condizioni al momento del guasto</summary><dl>${fault.freeze.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details><button id="clr" style="margin-top:10px">Cancella codici</button>` : `<p>${S.cleared ? 'Memoria cancellata. Avvia il motore e controlla se il codice ritorna.' : 'Nessun codice in memoria. Il guasto potrebbe essere solo meccanico.'}</p>`); if ($('clr')) $('clr').onclick = () => { S.cleared++; sim.runTime = 0; drawScan(); }; }
  if (S.stab === 'live') { $('s-live').innerHTML = (sim.running ? '' : '<p>Avvia il motore per leggere i parametri.</p>') + CH().map(c => `<div class="ch"><div><span>${c.n}</span><b id="v-${c.k}"></b></div><canvas id="c-${c.k}" width="640" height="104"></canvas></div>`).join('') + (S.diesel ? '<div class="ch"><div><span>Correzione iniettori</span></div><canvas id="c-trim" width="640" height="150"></canvas></div>' : ''); }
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
function drawDots() { $('score').textContent = `${S.solved.length} su ${faults.length}`; $('dots').innerHTML = faults.map((f, i) => `<i class="${S.solved.includes(f.id) ? 'on' : ''}" title="Caso ${i + 1}">${i + 1}</i>`).join(''); }
function solution(ok) { const b = $('fb'); S.over = true; $('confirm').disabled = true; b.hidden = false; b.className = ok ? 'good' : 'bad'; b.innerHTML = `<b>${ok ? 'Diagnosi corretta' : 'Il guasto era: ' + fault.label}</b><p>${fault.explanation}</p><p><b>Intervento:</b> ${fault.intervention}</p>`; }
$('confirm').onclick = () => {
  const v = $('diag').value, b = $('fb'); if (!v) { b.hidden = false; b.className = ''; b.textContent = 'Scegli prima una causa dall\'elenco.'; return; }
  if (v === fault.id) { if (!S.solved.includes(v)) { S.solved.push(v); store.set({ solved: S.solved }); } drawDots(); return solution(true); }
  S.tries++; b.hidden = false; b.className = 'bad'; b.innerHTML = `<b>Non è questo il guasto</b>${S.mode === 'guided' ? `<p>${fault.hint}</p>` : '<p>Controlla di nuovo i rilievi e riprova.</p>'}${S.tries > 1 ? '<button>Mostra soluzione</button>' : ''}`; const q = b.querySelector('button'); if (q) q.onclick = () => solution(false);
};

/* ---------- collegamenti ---------- */
$('tools').innerHTML = TOOLS.map(t => `<button data-id="${t.id}" aria-pressed="false"><b>${t.name}</b><small>${t.use}</small></button>`).join('');
$('tools').onclick = e => { const b = e.target.closest('button'); if (b) selectTool(S.tool === b.dataset.id ? null : b.dataset.id); };
$('views').onclick = e => e.target.dataset.v && setView(e.target.dataset.v);
$('parts').onclick = e => e.target.dataset.p && togglePart(e.target.dataset.p);
$('ign').onclick = () => ignition(!sim.running); $('thr').oninput = e => sim.throttle = e.target.value / 100;
$('snd').onclick = () => { sound.on = !sound.on; $('snd').textContent = sound.on ? 'Audio attivo' : 'Audio spento'; $('snd').setAttribute('aria-pressed', sound.on); };
document.querySelector('.tabs').onclick = e => { const t = e.target.dataset.t; if (!t) return; document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b === e.target)); for (const k of ['tools', 'scan', 'diag']) $('t-' + k).hidden = k !== t; };
$('scOn').onclick = () => { S.scan = true; drawScan(); }; $('scTabs').onclick = e => { if (e.target.dataset.s) { S.stab = e.target.dataset.s; drawScan(); } };
$('newCase').onclick = () => newCase($('caseSel').value); $('caseSel').onchange = e => newCase(e.target.value);
$('kind').onchange = e => { S.kind = e.target.value; store.set({ kind: S.kind }); newCase($('caseSel').value); };
$('fuel').onchange = e => { S.diesel = e.target.value === 'd'; store.set({ diesel: S.diesel }); fillCases(); newCase(); };
$('mode').onchange = e => { S.mode = e.target.value; store.set({ mode: S.mode }); document.body.classList.toggle('exam', S.mode === 'exam'); };
const cv = $('scene'); let down = null, movT = 0;
cv.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
cv.addEventListener('pointermove', e => { if (e.buttons || performance.now() - movT < 70 || !scene) return; movT = performance.now(); const id = scene.pick(e.clientX, e.clientY); scene.highlight(partInfo[id] ? id : null); cv.style.cursor = partInfo[id] ? 'pointer' : 'grab'; cv.title = partInfo[id]?.[0] || ''; });
cv.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const id = scene.pick(e.clientX, e.clientY), i = partInfo[id]; if (id === 'hood' && S.view === 'car') return setView('bay'); $('info').hidden = !i; if (i) { $('info').firstElementChild.textContent = i[0]; $('info').lastElementChild.textContent = i[1]; } });

/* ---------- avvio ---------- */
let last = 0; function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; requestAnimationFrame(frame);
  sim.step(dt); scene.update(sim, dt, fault); placeMarks(); dash(); live(dt); sound.update(sim, fault, LAYOUTS[S.kind].order, S.view);
}
try {
  $('kind').value = S.kind; $('fuel').value = S.diesel ? 'd' : 'b'; $('mode').value = S.mode; document.body.classList.toggle('exam', S.mode === 'exam');
  await new Promise(r => setTimeout(r, 30)); scene = new Scene3D(cv); fillCases(); newCase(); drawDots(); scene.jump('car'); $('load').hidden = true; requestAnimationFrame(frame);
  window.banco = { S, get sim() { return sim; }, get fault() { return fault; }, scene, newCase, setView, measure, ignition, togglePart };
} catch (e) { console.error(e); $('load').textContent = 'Questo computer non riesce a mostrare la grafica 3D. Prova con Chrome, Edge o Safari aggiornati e controlla che l\'accelerazione grafica sia attiva.'; }
