// Stanza del docente: verifica con voto oppure sfida a punti.
// Il browser del docente fa da arbitro: prepara i casi, tiene le soluzioni, corregge e conta le uscite dalla pagina.
// PeerJS serve solo a far incontrare i browser: nomi e punteggi non passano da nessun archivio in rete.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), $ = id => document.getElementById(id);
const PRE = 'banco-officina-', LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ', WAIT = 3500, SAVE = 'banco_sessione', CLASS = 'banco_classe', mm = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const letters = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => LET[v % LET.length]).join(''), num = x => String(x).replace('.', ','), clean = s => s.toUpperCase().replace(/[^A-Z]/g, '');
const mem = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const RULES = { base: 500, speed: 500, order: [200, 100, 50], proof: 100, wrong: 100, lock: 15, out: 200, outExam: 5, outTime: 60 };
export function roundPoints(t, T, place, wrong, proof) { return Math.max(0, Math.round(RULES.base + RULES.speed * Math.max(0, 1 - t / T) + (RULES.order[place] || 0) + (proof ? RULES.proof : 0) - wrong * RULES.wrong)); }
export function grades(list, mode, rounds) {      // list ordinata per punti
  const n = list.length; return list.map(p => { if (mode === 'points') return Math.round(Math.min(10, 4 + 6 * p.score / (rounds * 1000)) * 2) / 2; const r = list.findIndex(q => q.score === p.score); return n < 2 ? 10 : Math.round((10 - 6 * r / (n - 1)) * 2) / 2; });
}
// verifica: 50 diagnosi, 25 metodo, 15 tempo per ogni guasto (media), 10 preventivo
export function examPoints(ok, proof, nm, t, ref) { return { dia: ok ? 50 : 0, met: (proof ? 15 : 0) + (nm >= 3 ? 10 : nm * 3), tem: ok ? Math.round(15 * Math.max(0, Math.min(1, 2 - t / ref))) : 0 }; }
export const examGrade = tot => Math.max(1, Math.round(tot / 10 * 2) / 2);

export function initChallenge(api) {
  let over = null, peer = null, H = null, P = null, tick = 0; const q = new URLSearchParams(location.search);
  const screen = html => { if (!over) { over = document.createElement('div'); over.className = 'ch-over'; over.setAttribute('role', 'dialog'); over.setAttribute('aria-label', 'Stanza'); document.body.append(over); } over.innerHTML = `<div class="ch-box">${html}</div>`; over.scrollTop = 0; return over; };
  const close = () => { over?.remove(); over = null; }, act = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
  function quit() { clearInterval(tick); H = null; const p = P; P = null; peer?.destroy(); peer = null; close(); $('hud').hidden = true; document.querySelectorAll('.ch-count,.ch-warn').forEach(e => e.remove()); api.pause(false); if (p) api.leave(); }
  const load = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('./vendor/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); });
  // indirizzo di un server d'incontro proprio: ?broker=nome:porta/percorso
  const opts = () => { const b = q.get('broker'); if (!b) return {}; const [, host, port, path] = b.match(/^([^:/]+)(?::(\d+))?(\/.*)?$/) || []; const loc = /^(localhost|127\.)/.test(host || ''); return { host, port: +port || 443, path: path || '/', secure: !loc }; };
  const ERR = { 'peer-unavailable': 'Nessuna stanza con questo codice. Controlla le lettere e che il docente l\'abbia aperta.', 'browser-incompatible': 'Questo browser non permette il collegamento diretto.', 'unavailable-id': 'La stanza risulta ancora aperta altrove. Chiudi le altre schede e riprova tra un minuto.' };
  const errText = e => ERR[e?.type] || 'Collegamento non riuscito. Serve internet, il sito aperto da GitHub Pages e una rete scolastica che non blocchi i collegamenti diretti (WebRTC).';
  const busy = t => { screen(`<h2>${t}</h2><button id="chX">Annulla</button>`); act('chX', quit); }, sel = (id, o, d) => `<select id="${id}">${o.map(([v, t]) => `<option value="${v}"${String(v) === String(d) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;

  /* ---------- ingresso ---------- */
  function home(msg = '') { const err = msg ? `<p class="ch-err" role="alert">${esc(msg)}</p>` : ''; api.teacher() ? setup(err) : enter(err); act('chX', quit); }
  function enter(err) {
    screen(`<div class="ch-top"><h2>Entra con un codice</h2><button id="chX">Chiudi</button></div>${err}<form class="ch-form" id="fS"><label>Codice ricevuto dal docente<input id="cCode" type="text" maxlength="12" autocapitalize="characters" autocomplete="off" value="${esc(clean(q.get('sfida') || '').slice(0, 8))}"></label><label id="cNameL">Soprannome<input id="cName" type="text" maxlength="18" autocomplete="off"></label><button class="main">Entra</button></form>`);
    const f = () => $('cNameL').hidden = clean($('cCode').value).length > 5; $('cCode').oninput = f; f(); $('fS').onsubmit = e => { e.preventDefault(); join(clean($('cCode').value), $('cName').value.trim()); };
  }
  function setup(err) {
    const old = mem.get(SAVE), cl = mem.get(CLASS) || {}, c = { mode: 'exam', n: 2, mult: 1.5, same: 1, vote: 'rank', T: 0, pen: 'points', max: 2, tol: 3, ...(cl.cfg || {}) };
    screen(`<div class="ch-top"><h2>Apri una stanza</h2><button id="chX">Chiudi</button></div>${err}${old ? `<p>C'è una stanza interrotta: ${old.H.players.length} studenti, ${new Date(old.at).toLocaleString('it-IT', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}. <button id="hR">Riprendi</button></p>` : ''}
    <form class="ch-form wideform" id="fT"><div><h3>Prova</h3><label>Tipo${sel('cM', [['exam', 'Verifica con voto, ognuno al suo ritmo'], ['race', 'Sfida a punti, tutti insieme']], c.mode)}</label><div class="ck">${Object.entries(api.MODS).map(([k, n]) => `<label><input type="checkbox" value="${k}"${!c.mods || c.mods.includes(k) ? ' checked' : ''}>${n}</label>`).join('')}</div><label>Numero di guasti${sel('cN', [1, 2, 3, 5, 8, 10].map(n => [n, n]), c.n)}</label>
    <label data-m="exam">Guasti${sel('cS', [[1, 'Gli stessi per tutti, in ordine diverso'], [0, 'Diversi per ogni studente']], c.same)}</label><label data-m="exam">Tempo totale${sel('cX', [[1, 'Giusto: il tempo di ricerca previsto'], [1.5, 'Normale: una volta e mezza'], [2, 'Ampio: il doppio']], c.mult)}</label>
    <label data-m="race">Tempo per ogni guasto${sel('cT', [[0, 'In base alla difficoltà del guasto'], [3, '3 minuti'], [5, '5 minuti'], [8, '8 minuti']], c.T)}</label><label data-m="race">Voto finale${sel('cV', [['rank', 'A classifica: 10 al primo, poi a scalare fino a 4'], ['points', 'Dal punteggio: chi risponde bene va bene, anche se è lento'], ['', 'Nessun voto, solo classifica']], c.vote)}</label></div>
    <div><h3>Chi lascia la pagina</h3><label>Penalità a ogni uscita${sel('cP', [['points', 'Punti in meno: 200 nella sfida, mezzo voto nella verifica'], ['time', 'Un minuto in meno'], ['warn', 'Solo avviso'], ['off', 'Nessun controllo']], c.pen)}</label><label>Esclusione, con il punteggio fatto fin lì${sel('cE', [[1, 'Alla prima uscita'], [2, 'Alla seconda uscita'], [3, 'Alla terza uscita'], [5, 'Alla quinta uscita'], [0, 'Mai']], c.max)}</label><label>Tolleranza${sel('cO', [[1, '1 secondo'], [3, '3 secondi'], [5, '5 secondi'], [10, '10 secondi']], c.tol)}</label>
    <h3>Codici personali</h3><label>Un nome o una sigla per riga. Lascia vuoto per far entrare tutti con un solo codice.<textarea id="cL">${esc(cl.text || '')}</textarea></label><p class="dim">L'elenco e i codici restano salvati solo in questo browser: puoi distribuirli anche il giorno prima. <button type="button" id="cC">Cancella elenco e codici</button></p></div><button class="main">Apri la stanza</button></form>`);
    const f = () => over.querySelectorAll('[data-m]').forEach(e => e.hidden = e.dataset.m !== $('cM').value); $('cM').onchange = f; f(); act('cC', () => { mem.set(CLASS, null); home(); }); act('hR', () => host(null, old));
    $('fT').onsubmit = e => {
      e.preventDefault(); const mods = [...e.target.querySelectorAll('.ck input:checked')].map(i => i.value), text = $('cL').value; if (!mods.length) return home('Scegli almeno un sistema.');
      const cfg = { mode: $('cM').value, mods, n: +$('cN').value, same: +$('cS').value, mult: +$('cX').value, T: +$('cT').value, vote: $('cV').value, pen: $('cP').value, max: +$('cE').value, tol: +$('cO').value }, names = [...new Set(text.split('\n').map(x => x.trim().slice(0, 40)).filter(Boolean))], codes = {}, used = new Set();
      for (const n of names) if (cl.codes?.[n]) used.add(codes[n] = cl.codes[n]); for (const n of names) while (!codes[n]) { const k = letters(3); if (!used.has(k)) used.add(codes[n] = k); }
      const room = names.length && cl.room || letters(5); mem.set(CLASS, { text, codes, room, cfg }); host({ cfg, code: room, codes: names.length ? codes : null });
    };
  }

  /* ---------- docente: apertura e salvataggio ---------- */
  const freshP = (key, name, code) => ({ key, name, code, raw: 0, right: 0, wrong: 0, exits: 0, drops: 0, res: [], i: -1 });
  function draw(cfg, n) { const all = shuffle(api.pool(cfg.mods)); return all.slice(0, n).map(x => ({ id: x.id, mod: x.mod, label: x.label, text: x.text, why: x.why, ref: x.minutes * 60, T: (cfg.T || x.minutes) * 60, ...api.prepare(x) })); }
  const save = () => { if (H && H.phase !== 'lobby') mem.set(SAVE, { at: Date.now(), H: { ...H, players: [...H.players.values()].map(({ c, seen, ...p }) => p) } }); };
  async function host(o, old, retry = 0) {
    busy(retry ? 'La stanza precedente si sta chiudendo, riprovo…' : 'Apro la stanza…'); try { await load(); } catch { return home('Non riesco a caricare la libreria di collegamento.'); }
    if (old) H = { ...old.H, players: new Map(old.H.players.map(p => [p.key, p])) };
    else { H = { ...o, players: new Map(), i: -1, phase: 'lobby', extra: 0 }; H.qs = draw(H.cfg, H.cfg.n); const no = new Set(H.qs.map(x => x.id)); H.quote = shuffle(api.pool(H.cfg.mods)).find(x => !no.has(x.id)) || H.qs[0]; H.quote = { label: H.quote.label, ...api.quote(H.quote.id, api.rate()), rate: api.rate() }; if (H.codes) for (const [n, k] of Object.entries(H.codes)) H.players.set('c' + k, freshP('c' + k, n, k)); }
    const mine = H, me = peer = new window.Peer(PRE + H.code, opts()); let open = false; const late = setTimeout(() => { if (!open && peer === me) { quit(); home(errText()); } }, 15000);
    me.on('open', () => { if (open) return; open = true; clearTimeout(late); api.pause(true); ({ lobby, exam: dash, final: () => H.cfg.mode === 'exam' ? examEnd() : final(), round: () => raceScreen(), pause: () => pauseScreen() })[H.phase](); });
    me.on('error', e => { if (open) return; clearTimeout(late); me.destroy(); if (H !== mine) return; if (e.type === 'unavailable-id' && retry < 14) return setTimeout(() => { if (H === mine) { const h = H; host(old ? null : { cfg: h.cfg, code: h.code, codes: h.codes }, old, retry + 1); } }, 5000); quit(); home(errText(e)); });
    me.on('disconnected', () => { if (peer === me && !me.destroyed) setTimeout(() => peer === me && !me.destroyed && me.reconnect(), 1500); });
    me.on('connection', c => { c.on('data', m => H && fromPlayer(c, m)); c.on('close', () => H && lost(c)); });
    clearInterval(tick); tick = setInterval(hostTick, 250);
  }
  const all = () => [...H.players.values()], active = () => all().filter(p => p.key && (p.c || p.i >= 0 || p.raw || p.ever)), say = (p, m) => { if (p.c?.open) p.c.send(m); };
  function lost(c) { for (const p of all()) if (p.c === c) { p.c = null; p.away = 0; if (running(p)) p.drops++; refresh(); } }
  const running = p => !p.ex && (H.phase === 'round' ? !p.done : H.phase === 'exam' && !p.end);
  function hostTick() {
    if (!H) return; const now = Date.now();
    for (const p of all()) { if (p.c && now - p.seen > 14000) lost(p.c); if (p.away && !p.counted && now - p.away > H.cfg.tol * 1000) leftPage(p); }
    if (H.phase === 'round') { const left = H.qs[H.i].T - (now - H.t0) / 1000, e = $('hT'); if (e) { e.textContent = mm(Math.min(left, H.qs[H.i].T)); e.classList.toggle('late', left < 30); } if (left <= 0) endRound(); }
    if (H.phase === 'exam') { const e = $('hT'); if (e) e.textContent = mm(Math.min(H.T + H.extra, leftOf(null))); for (const p of all()) if (p.i >= 0 && !p.end && !p.ex && leftOf(p) <= 0) finish(p, 'tempo scaduto'); if (leftOf(null) <= 0 || active().length && active().every(p => p.end)) examClose(); else if (now - (H.lastR || 0) > 1000) { H.lastR = now; refresh(); } }
  }

  /* ---------- docente: uscite dalla pagina ---------- */
  const fined = p => H.cfg.pen === 'points' ? p.exits : 0, score = p => Math.max(0, p.raw - fined(p) * RULES.out);
  function leftPage(p) {
    p.counted = true; if (!running(p)) return; p.exits++; const c = H.cfg; if (c.max && p.exits >= c.max) p.ex = true;
    if (c.pen === 'time' && H.phase === 'round') p.until = Math.max(p.until || 0, Date.now() + RULES.outTime * 1000);
    if (p.ex) say(p, { t: 'expelled', name: p.name }); else say(p, { t: 'pen', n: p.exits, max: c.max, pen: c.pen, mode: c.mode, left: H.phase === 'exam' ? leftOf(p) : null, score: score(p) }); refresh(); checkRound();
  }
  function forgive(key) { const p = H.players.get(key); if (!p || !p.exits) return; p.exits--; p.until = 0; const was = p.ex; if (was) p.ex = false; if (H.phase === 'exam') { if (!p.end) was ? sendTask(p) : say(p, { t: 'left', left: leftOf(p) }); } else if (H.phase === 'round') say(p, roundMsg(p)); else if (was) say(p, { t: 'wait' }); refresh(); }

  /* ---------- docente: messaggi degli studenti ---------- */
  function fromPlayer(c, m) {
    if (!m || typeof m !== 'object') return; const now = Date.now();
    if (m.t === 'join') {
      const dev = String(m.key).slice(0, 40); let p;
      if (H.codes) { p = H.players.get('c' + String(m.code || '')); if (!p) return c.send({ t: 'refused', why: 'Codice personale non valido.' }); if (p.dev && p.dev !== dev) return c.send({ t: 'refused', why: 'Questo codice è già stato usato su un altro computer. Avvisa il docente.' }); p.dev = dev; }
      else { p = H.players.get(dev); if (!p) { if (H.players.size >= 60) return; const base = String(m.name || '').trim().slice(0, 18) || 'Studente'; let name = base, k = 2; while (all().some(x => x.name.toLowerCase() === name.toLowerCase())) name = `${base} ${k++}`; p = freshP(dev, name); H.players.set(dev, p); } }
      if (p.c && p.c !== c) { const o = p.c; p.c = null; if (o.open) o.send({ t: 'dup' }); } p.c = c; p.seen = now; p.ever = true; p.away = 0; p.counted = false; const g = H.cfg;
      say(p, { t: 'in', name: p.name, mode: g.mode, n: H.qs.length, pen: g.pen, max: g.max, tol: g.tol, score: score(p) });
      if (p.ex) say(p, { t: 'expelled' }); else if (H.phase === 'round') say(p, roundMsg(p)); else if (H.phase === 'exam') p.end ? say(p, { t: 'done' }) : sendTask(p); return refresh();
    }
    const p = all().find(x => x.c === c); if (!p) return; p.seen = now;
    if (m.t === 'segn') {                          // segnalazione durante il compito: arriva anche da chi ha finito o è escluso
      p.sg = (p.sg || 0) + 1; if (p.sg > 15) return; const q = H.qs[p.i], r = { ...m.r, cartella: 'compito', nome: p.name, chi: 'studente', stato: 'nuova', nota: '' }; r.dove = { ...(m.r?.dove || {}), Stanza: H.code, ...(q ? { Guasto_vero: `${api.MODS[q.mod]}: ${q.id}` } : {}) }; api.segnala(r); return say(p, { t: 'segnok', id: String(m.r?.id).slice(0, 8) });
    }
    if (m.t === 'ping') { if (Array.isArray(m.m) && m.i === p.i) { p.m = [...new Set([...(p.m || []), ...m.m.slice(0, 40).map(String)])]; p.scan ||= !!m.scan; } return; }
    if (m.t === 'out') { if (H.cfg.pen !== 'off' && running(p) && !p.away) { p.away = now; p.counted = false; refresh(); } return; }
    if (m.t === 'back') { if (p.away && !p.counted && m.ms >= H.cfg.tol * 1000) leftPage(p); p.away = 0; p.counted = false; return refresh(); }
    if (p.ex) return; if (H.phase === 'round') raceAnswer(p, m); else if (H.phase === 'exam') examAnswer(p, m);
  }
  const proof = (r, m, scan) => r.bad.some(b => m.includes(b)) || !r.bad.length && !!scan;
  let lastHtml = ''; const put = (id, html) => { const e = $(id); if (e && (html !== lastHtml || !e.innerHTML)) { e.innerHTML = html; lastHtml = html; } };
  function refresh() { if (!H) return; save(); if (H.phase === 'lobby') { const e = $('hN'); if (e) { e.innerHTML = names(); $('hGo').disabled = !all().some(p => p.c); $('hC').textContent = all().filter(p => p.c).length; } } else if (H.phase === 'round') put('hB', live()); else if (H.phase === 'exam') put('hB', rows()); }
  const names = () => H.codes ? all().map(p => `<span class="${p.c ? '' : 'gone'}">${esc(p.name)}</span>`).join('') : all().map(p => `<span class="${p.c ? '' : 'gone'}">${esc(p.name)}</span>`).join('') || '<p>Nessuno, per ora.</p>';
  const exitsTxt = p => (p.away && running(p) ? 'fuori pagina' : p.exits ? `${p.exits}${H.cfg.max ? ' su ' + H.cfg.max : ''}` : '0') + (p.drops ? `, scollegato ${p.drops} ${p.drops > 1 ? 'volte' : 'volta'}` : ''), pardon = p => p.exits ? `<button data-f="${esc(p.key)}">${p.ex ? 'Riammetti' : 'Annulla uscita'}</button>` : '';
  const wire = () => over.onclick = e => { const k = e.target.dataset?.f; if (k !== undefined) forgive(k); };
  const RULE = () => { const c = H?.cfg || P; return c.pen === 'off' ? '' : `Non lasciare questa pagina: dopo ${c.tol} ${c.tol > 1 ? 'secondi' : 'secondo'} conta come uscita. ${{ points: c.mode === 'exam' ? 'Ogni uscita toglie mezzo voto.' : `Ogni uscita toglie ${RULES.out} punti.`, time: 'Ogni uscita toglie un minuto.', warn: 'Il docente viene avvisato.' }[c.pen]}${c.max ? ` Alla ${['', 'prima', 'seconda', 'terza', '', 'quinta'][c.max]} la prova finisce.` : ''}`; };

  function lobby() {
    const url = new URL(location.href); url.hash = ''; url.search = ''; if (q.get('broker')) url.searchParams.set('broker', q.get('broker')); const ex = H.cfg.mode === 'exam', link = c => { url.searchParams.set('sfida', c); return url.href; };
    screen(`<div class="ch-top"><h2>${ex ? 'Verifica' : 'Sfida'}: ${H.codes ? 'codici personali' : 'codice della stanza'}</h2><button id="chX">Chiudi la stanza</button></div>${H.codes ? `<div class="codes">${all().map(p => `<div><span>${esc(p.name)}</span><b>${H.code}-${p.code}</b></div>`).join('')}</div><button id="hL">Copia elenco con i link</button>` : `<div class="ch-code">${H.code}</div><button id="hL">Copia il link per gli studenti</button>`}
    <p>Aprite il simulatore, premete "Entra con un codice" e scrivete il codice.${H.codes ? '' : ' Usate un soprannome, non il nome completo.'} ${RULE()}</p><h3>Collegati: <span id="hC">0</span></h3><div class="ch-names" id="hN">${names()}</div>
    <p>${ex ? `${H.qs.length} ${H.qs.length > 1 ? 'guasti' : 'guasto'} e un preventivo. Su 100 punti: diagnosi 50, metodo 25, tempo 15, preventivo 10. Una sola risposta per guasto.` : `${H.qs.length} ${H.qs.length > 1 ? 'guasti' : 'guasto'}. Risposta giusta ${RULES.base} punti, fino a ${RULES.speed} per la velocità, ${RULES.order.join(', ')} ai primi tre, ${RULES.proof} a chi ha misurato davvero l'anomalia. Ogni errore toglie ${RULES.wrong} punti e blocca per ${RULES.lock} secondi.`}</p><div class="ch-act"><button id="hGo" class="main" disabled>Via!</button></div>`);
    act('hL', e => api.copy(H.codes ? all().map(p => `${p.name}\t${H.code}-${p.code}\t${link(H.code + p.code)}`).join('\n') : link(H.code), e.target)); act('hGo', ex ? startExam : next); act('chX', quit); refresh();
  }
  const bye = e => { const b = e.target; if (b.dataset.sure) { mem.set(SAVE, null); return quit(); } b.dataset.sure = 1; b.textContent = 'Sicuro? Premi di nuovo'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Chiudi la stanza'; }, 4000); };

  /* ---------- docente: verifica ---------- */
  const leftOf = p => H.T + H.extra - (p && H.cfg.pen === 'time' ? p.exits * RULES.outTime : 0) - (Date.now() - H.t0) / 1000;
  function startExam() { H.phase = 'exam'; H.t0 = Date.now() + WAIT; H.T = Math.round(H.qs.reduce((s, x) => s + x.ref, 0) * H.cfg.mult) + 120; H.started = true; for (const p of all()) if (p.c) sendTask(p, WAIT); dash(); }
  function sendTask(p, wait) {
    if (p.i < 0) { p.i = 0; p.qs = H.cfg.same ? shuffle(H.qs) : draw(H.cfg, H.cfg.n); p.t0 = Math.max(H.t0, Date.now()); p.m = []; p.scan = false; } if (p.end) return say(p, { t: 'done' });
    if (p.i < p.qs.length) { const r = p.qs[p.i]; say(p, { t: 'task', i: p.i, n: p.qs.length, conf: r.conf, pub: r.pub, left: leftOf(p), wait }); } else say(p, { t: 'quote', left: leftOf(p), q: { label: H.quote.label, parts: H.quote.parts, hours: H.quote.hours, rate: H.quote.rate } });
  }
  function examAnswer(p, m) {
    if (p.end || p.i < 0) return; if (m.t === 'answer' && m.i === p.i && p.i < p.qs.length) { const r = p.qs[p.i], now = Date.now(), ms = [...new Set([...(p.m || []), ...(Array.isArray(m.m) ? m.m.slice(0, 40).map(String) : [])])].filter(x => r.pub.readings[x]), pf = proof(r, ms, p.scan || m.scan), ok = m.v === r.id, t = Math.round((now - p.t0) / 1000); p.res.push({ ok, given: String(m.txt || '').slice(0, 80), label: r.label, why: r.why, t, nm: ms.length, pf, ref: r.ref, se: Math.max(0, Math.min(99, m.se | 0)), ...examPoints(ok, pf, ms.length, t, r.ref) }); { const x = p.res.at(-1); x.met = Math.max(0, x.met - 3 * x.se); } p.i++; p.t0 = now; p.m = []; p.scan = false; sendTask(p); refresh(); }
    else if (m.t === 'quote' && p.i >= p.qs.length) { p.q = (Math.abs(m.man - H.quote.man) < 1 ? 4 : 0) + (Math.abs(m.tot - H.quote.tot) < 1 ? 6 : 0); finish(p); }
  }
  function finish(p, why = '') { if (p.end) return; p.end = why || 'consegnata'; say(p, { t: 'done', why }); refresh(); }
  const total = p => Math.max(0, Math.round(p.res.reduce((s, r) => s + r.dia + r.met + r.tem, 0) / H.qs.length) + (p.q || 0) - fined(p) * RULES.outExam);
  const status = p => p.ex ? 'escluso' : p.end || (p.i < 0 ? (p.c ? 'in attesa' : 'non entrato') : (p.c ? '' : 'scollegato, ') + (p.i < H.qs.length ? `guasto ${p.i + 1} di ${H.qs.length}` : 'preventivo'));
  const rows = () => `<thead><tr><th>Nome</th><th>A che punto è</th><th>Risposte</th><th>Uscite</th><th class="n">Punti</th><th></th></tr></thead><tbody>${all().map(p => `<tr class="${p.ex || p.away && running(p) ? 'out' : ''}"><td>${esc(p.name)}</td><td>${status(p)}</td><td>${p.res.map(r => r.ok ? 'giusta' : 'sbagliata').join(', ') || '-'}</td><td>${exitsTxt(p)}</td><td class="n">${total(p)}</td><td>${pardon(p)}${p.dev && !p.c && !p.end ? ` <button data-d="${esc(p.key)}">Libera codice</button>` : ''}</td></tr>`).join('')}</tbody>`;
  function dash() {
    screen(`<div class="ch-top"><h2>Verifica in corso</h2><div class="ch-time" id="hT"></div></div><p class="dim">Questa pagina mostra i risultati: non proiettarla.</p><table id="hB"></table><div class="ch-act"><button id="hM">Dai 5 minuti in più</button><button id="hE">Ritira tutte le prove</button></div>`); lastHtml = '';
    over.onclick = e => { const d = e.target.dataset || {}; if (d.f !== undefined) forgive(d.f); if (d.d !== undefined) { const p = H.players.get(d.d); if (p) p.dev = null; refresh(); } };
    act('hM', () => { H.extra += 300; for (const p of all()) if (!p.end && !p.ex) say(p, { t: 'left', left: leftOf(p) }); refresh(); }); act('hE', e => { const b = e.target; if (b.dataset.sure) return examClose(); b.dataset.sure = 1; b.textContent = 'Sicuro? Premi di nuovo'; }); refresh();
  }
  function examClose() { if (H.phase !== 'exam') return; for (const p of all()) if (p.i >= 0 && !p.end && !p.ex) finish(p, 'ritirata'); H.phase = 'final'; save(); examEnd(); }
  const sheet = p => [`Studente: ${p.name}`, `Data: ${new Date(H.t0).toLocaleString('it-IT')}`, ...p.res.map((r, i) => `Guasto ${i + 1}: ${r.label}. Risposta: ${r.given || '-'} (${r.ok ? 'giusta' : 'sbagliata'}). Diagnosi ${r.dia}/50, metodo ${r.met}/25 (${r.nm} misure, ${r.pf ? 'anomalia trovata' : 'anomalia non misurata'}${r.se ? `, ${r.se} errori di sicurezza` : ''}), tempo ${r.tem}/15 (${mm(r.t)})`), `Guasti senza risposta: ${H.qs.length - p.res.length}`, `Preventivo: ${p.q ?? 0}/10`, `Uscite dalla pagina: ${p.exits}${p.drops ? `, scollegamenti: ${p.drops}` : ''}${p.ex ? ', prova interrotta' : ''}`, `Totale: ${total(p)}/100, voto indicativo ${num(examGrade(total(p)))}`].join('\n');
  function examEnd() {
    const l = active().sort((a, b) => a.name.localeCompare(b.name, 'it')); screen(`<h2>Risultati della verifica</h2><table><thead><tr><th>Nome</th><th>Guasti trovati</th><th>Uscite</th><th class="n">Punti</th><th class="n">Voto</th></tr></thead><tbody>${l.map(p => `<tr><td>${esc(p.name)}${p.ex ? ' (escluso)' : ''}</td><td>${p.res.filter(r => r.ok).length} su ${H.qs.length}</td><td>${exitsTxt(p)}</td><td class="n">${total(p)}</td><td class="n">${num(examGrade(total(p)))}</td></tr>`).join('')}</tbody></table><p>Il voto è indicativo. I risultati restano solo in questo browser finché non chiudi la stanza: copiali prima.</p><div class="ch-act"><button id="hK" class="main">Copia la tabella</button><button id="hS">Copia le schede complete</button><button id="hV">Mostra risultati e soluzioni agli studenti</button><button id="chX">Chiudi la stanza</button></div>`);
    act('hK', e => api.copy(['Nome\tGuasti trovati\tPreventivo\tUscite\tScollegamenti\tPunti\tVoto', ...l.map(p => [p.name + (p.ex ? ' (escluso)' : ''), p.res.filter(r => r.ok).length, p.q ?? 0, p.exits, p.drops, total(p), num(examGrade(total(p)))].join('\t'))].join('\n'), e.target)); act('hS', e => api.copy(l.map(sheet).join('\n\n'), e.target));
    act('hV', e => { for (const p of l) say(p, { t: 'result', tot: total(p), vote: num(examGrade(total(p))), res: p.res.map(r => ({ ok: r.ok, label: r.label, why: r.why, pts: r.dia + r.met + r.tem })), q: p.q ?? 0, exits: p.exits }); e.target.textContent = 'Inviati'; }); act('chX', bye);
  }

  /* ---------- docente: sfida ---------- */
  const board = () => all().filter(p => p.ever).map(p => Object.assign(p, { score: score(p) })).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'it')), rankOf = p => 1 + board().filter(x => x.score > p.score).length;
  const roundMsg = p => { const r = H.qs[H.i]; return { t: 'round', i: H.i, n: H.qs.length, conf: r.conf, pub: r.pub, T: r.T, left: r.T - (Date.now() - H.t0) / 1000, done: !!p.done, score: score(p) }; };
  function raceAnswer(p, m) {
    if (m.t !== 'answer' || m.i !== H.i || p.done) return; const r = H.qs[H.i], t = Math.max(0, (Date.now() - H.t0) / 1000); if (t > r.T || p.until > Date.now()) return;
    if (m.v === r.id) { const place = all().filter(x => x.done).length, pf = proof(r, [...(p.m || []), ...(Array.isArray(m.m) ? m.m.slice(0, 40).map(String) : [])], p.scan || m.scan); p.done = { t, pts: roundPoints(t, r.T, place, p.wrong, pf) }; p.raw += p.done.pts; p.right++; say(p, { t: 'ok', pts: p.done.pts, place: place + 1, score: score(p), proof: pf }); }
    else { p.wrong++; p.until = Date.now() + (RULES.lock - 1) * 1000; say(p, { t: 'no', lock: RULES.lock }); } refresh(); checkRound();
  }
  function checkRound() { if (H.phase === 'round' && all().filter(x => x.c).every(x => x.done || x.ex)) setTimeout(() => H?.phase === 'round' && all().filter(x => x.c).every(x => x.done || x.ex) && endRound(), 900); }
  const live = () => `<tbody>${board().map((p, i) => `<tr class="${p.ex || p.away && running(p) ? 'out' : i ? '' : 'first'}"><td class="n">${rankOf(p)}</td><td>${esc(p.name)}${p.c ? '' : ' (scollegato)'}</td><td>${p.ex ? 'escluso' : p.away && running(p) ? 'fuori pagina' : p.done ? `risolto in ${mm(p.done.t)}` : p.wrong ? `${p.wrong} ${p.wrong > 1 ? 'errori' : 'errore'}` : H.phase === 'round' ? 'sta cercando' : 'non risolto'}${p.exits && !p.ex ? `, uscite: ${p.exits}` : ''}</td><td class="n">${p.score}</td><td>${pardon(p)}</td></tr>`).join('')}</tbody>`;
  function next() { H.i++; H.phase = 'round'; H.t0 = Date.now() + WAIT; for (const p of all()) Object.assign(p, { done: null, wrong: 0, until: 0, m: [], scan: false, i: H.i }); for (const p of all()) if (!p.ex) say(p, { ...roundMsg(p), wait: WAIT }); raceScreen(); }
  function raceScreen() { const r = H.qs[H.i]; screen(`<div class="ch-top"><h2>Guasto ${H.i + 1} di ${H.qs.length}: ${api.MODS[r.mod].toLowerCase()}</h2><div class="ch-time" id="hT">${mm(r.T)}</div></div><p class="ch-case">${esc(r.text)}</p><table id="hB"></table><div class="ch-act"><button id="hE">Chiudi questo guasto</button><button id="chX">Chiudi la stanza</button></div>`); lastHtml = ''; wire(); act('hE', endRound); act('chX', bye); refresh(); }
  function endRound() { if (H.phase !== 'round') return; H.phase = 'pause'; const r = H.qs[H.i], last = H.i === H.qs.length - 1, b = board(); for (const p of all()) if (!p.ex) say(p, { t: 'end', label: r.label, why: r.why, pts: p.done?.pts || 0, score: score(p), rank: p.ever ? rankOf(p) : 0, of: b.length, last }); if (last) { H.phase = 'final'; save(); return final(); } save(); pauseScreen(); }
  function pauseScreen() { const r = H.qs[H.i]; screen(`<h2>Era: ${esc(r.label)}</h2><p class="ch-case">${esc(r.why)}</p><table>${live()}</table><div class="ch-act"><button id="hG" class="main">Prossimo guasto</button><button id="chX">Chiudi la stanza</button></div>`); wire(); act('hG', next); act('chX', bye); }
  function final() {
    const r = H.qs.at(-1), b = board(), v = H.cfg.vote ? grades(b, H.cfg.vote, H.qs.length) : null; b.forEach((p, i) => say(p, { t: 'final', rank: rankOf(p), of: b.length, score: p.score, right: p.right, n: H.qs.length, vote: v ? num(v[i]) : '' }));
    screen(`<h2>Classifica finale</h2><table><thead><tr><th class="n">Posto</th><th>Nome</th><th class="n">Risolti</th><th class="n">Uscite</th><th class="n">Punti</th>${v ? '<th class="n">Voto</th>' : ''}</tr></thead><tbody>${b.map((p, i) => `<tr class="${i ? '' : 'first'}"><td class="n">${rankOf(p)}</td><td>${esc(p.name)}${p.ex ? ' (escluso)' : ''}</td><td class="n">${p.right} su ${H.qs.length}</td><td class="n">${p.exits}</td><td class="n">${p.score}</td>${v ? `<td class="n">${num(v[i])}</td>` : ''}</tr>`).join('')}</tbody></table><p>L'ultimo guasto era: ${esc(r.label)}. Copia la classifica prima di chiudere.</p><div class="ch-act"><button id="hK" class="main">Copia la classifica</button><button id="chX">Chiudi la stanza</button></div>`);
    act('hK', e => api.copy(['Posto\tNome\tRisolti\tUscite\tPunti' + (v ? '\tVoto' : ''), ...b.map((p, i) => [rankOf(p), p.name + (p.ex ? ' (escluso)' : ''), p.right, p.exits, p.score, ...(v ? [num(v[i])] : [])].join('\t'))].join('\n'), e.target)); act('chX', bye);
  }
  addEventListener('beforeunload', e => { if (H && H.phase !== 'final' && H.phase !== 'lobby' || P?.live) e.preventDefault(); });

  /* ---------- studente ---------- */
  const device = () => { try { let k = localStorage.getItem('banco_dispositivo'); if (!k) localStorage.setItem('banco_dispositivo', k = crypto.randomUUID()); return k; } catch { return device.k ||= String(Math.random()); } };
  async function join(full, name) {
    const code = full.slice(0, 5), mine = full.slice(5, 8); if (full.length !== 5 && full.length !== 8) return home('Il codice è di 5 lettere, oppure di 8 se è personale.'); if (!mine && !name) return home('Scrivi un soprannome.'); busy('Mi collego…'); try { await load(); } catch { return home('Non riesco a caricare la libreria di collegamento.'); }
    P = { code, score: 0, in: false, k: 0 }; const me = P; peer = new window.Peer(opts()); const pr = peer; setTimeout(() => { if (P === me && !me.in) { P = null; quit(); home(errText()); } }, 20000);
    const link = () => { if (P !== me || pr.destroyed || me.stop) return; const c = me.c = pr.connect(PRE + code, { reliable: true }); c.on('open', () => c.send({ t: 'join', name, code: mine, key: device() })); c.on('data', m => P === me && me.c === c && fromHost(m));
      // se il docente chiude o ricarica la pagina il browser può restare a lungo in attesa: dopo 5 secondi si ricollega
      let iceT; c.on('iceStateChanged', st => { clearTimeout(iceT); if (st === 'disconnected') iceT = setTimeout(() => P === me && me.c === c && c.close(), 5000); }); c.on('close', () => { if (P === me && me.c === c && !me.stop) { if (me.live) hud('Collegamento perso, riprovo…'); setTimeout(link, 2000); } }); };
    pr.on('open', link); pr.on('disconnected', () => { if (P === me && !pr.destroyed) setTimeout(() => P === me && !pr.destroyed && pr.reconnect(), 1500); }); pr.on('error', e => { if (P !== me) return; if (!me.in) { P = null; quit(); home(errText(e)); } else if (e.type === 'peer-unavailable') setTimeout(link, 3000); });
    tick = setInterval(() => { if (P !== me) return; if (++me.k % 12 === 0) send({ t: 'ping', i: me.i, ...api.measured() }); if (me.live) hud(); }, 250);
  }
  const send = m => { if (P?.c?.open) { P.c.send(m); return true; } return false; };
  // uscita dalla pagina: scheda nascosta oppure finestra senza attenzione
  let gone = 0; const leave = () => { if (P?.live && !gone && P.pen !== 'off') { gone = Date.now(); send({ t: 'out' }); } }, back = () => { if (gone) { const ms = Date.now() - gone; gone = 0; if (P) send({ t: 'back', ms }); } };
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' ? leave() : document.hasFocus() && back()); addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) leave(); }, 60)); addEventListener('focus', () => document.visibilityState !== 'hidden' && back());
  function hud(msg) { const h = $('hud'); h.hidden = false; const left = (P.t1 - Date.now()) / 1000; h.innerHTML = msg ? `<span>${msg}</span>` : `<span>${P.i < P.n ? `Guasto ${P.i + 1} di ${P.n}` : 'Preventivo'}</span><b>${P.done ? 'risolto' : mm(P.T ? Math.min(left, P.T) : left)}</b>${P.mode === 'race' ? `<span>${P.score} punti</span>` : ''}`; }
  const wait = (t, p = '') => { P.live = false; $('hud').hidden = true; api.pause(true); screen(`<h2>${t}</h2>${p}<div class="ch-act"><button id="chX">Esci</button></div>`); act('chX', quit); }, warn = (t, p) => { document.querySelector('.ch-warn')?.remove(); const d = document.createElement('div'); d.className = 'ch-warn'; d.setAttribute('role', 'alertdialog'); d.innerHTML = `<div><h2>${t}</h2><span>${p}</span><br><button class="main">Continua la prova</button></div>`; d.querySelector('button').onclick = () => d.remove(); document.body.append(d); };
  function count(ms) { if (!ms) return; const d = document.createElement('div'); d.className = 'ch-count'; document.body.append(d); const z = Date.now() + ms, f = () => { const s = Math.ceil((z - Date.now()) / 1000); if (s <= 0 || !P) return d.remove(); d.textContent = s; setTimeout(f, 100); }; f(); }
  const lostMsg = () => hud('Collegamento perso, riprovo…');
  function fromHost(m) {
    const me = P; if (m.t === 'segnok') return api.segnalata(m.id); if (m.t === 'refused') { P.stop = true; P = null; quit(); return home(m.why); } if (m.t === 'dup') { P.stop = true; return wait('Prova aperta in un\'altra scheda', '<p class="ch-case">Continua da quella.</p>'); }
    if (m.t === 'in') { setTimeout(() => api.rientrato(), 300); Object.assign(P, { in: true, name: m.name, mode: m.mode, pen: m.pen, max: m.max, tol: m.tol, score: m.score }); if (!P.live) wait(`Ci sei, ${esc(m.name)}`, `<p class="ch-case">Aspetta il via del docente.</p><p>${RULE()}</p>`); }
    if (m.t === 'wait') wait('Sei di nuovo in gara', '<p class="ch-case">Aspetta il prossimo guasto.</p>');
    if (m.t === 'round') {
      const fresh = P.i !== m.i || !P.live; Object.assign(P, { i: m.i, n: m.n, T: m.T, t1: Date.now() + m.left * 1000, done: m.done, score: m.score, live: true }); if (!fresh) return hud(); clearTimeout(P.lk); close(); api.pause(false);
      api.play(m.conf, m.pub, v => { if (!send({ t: 'answer', i: P.i, v, ...api.measured() })) lostMsg(); }); count(m.wait);
    }
    if (m.t === 'ok') { P.done = true; P.score = m.score; api.feedback('good', `<b>Giusto! ${m.pts} punti</b><p>Sei ${m.place}° a risolverlo.${m.proof ? '' : ' Non hai misurato l\'anomalia: hai perso il bonus.'} Aspetta gli altri.</p>`, true); }
    if (m.t === 'no') lock(m.lock, 'Sbagliato: 100 punti in meno');
    if (m.t === 'end') { clearTimeout(P.lk); P.score = m.score; wait(m.pts ? `+${m.pts} punti` : 'Tempo scaduto', `<p class="ch-case">Era: ${esc(m.label)}. Sei ${m.rank}° su ${m.of}, con ${m.score} punti.</p><p>${esc(m.why)}</p>`); }
    if (m.t === 'final') { P.stop = true; wait(`${m.rank}° su ${m.of}`, `<p class="ch-case">${m.score} punti, ${m.right} ${m.right === 1 ? 'guasto risolto' : 'guasti risolti'} su ${m.n}.${m.vote ? ` Voto ${m.vote}.` : ''}</p>`); }
    if (m.t === 'task') {
      const fresh = P.i !== m.i || !P.live; Object.assign(P, { i: m.i, n: m.n, T: 0, t1: Date.now() + m.left * 1000, live: true }); if (!fresh) return hud(); close(); api.pause(false); let sure = '';
      api.play(m.conf, m.pub, v => { if (sure !== v) { sure = v; return api.feedback('', `<b>Consegni questa diagnosi?</b><p>${esc(api.chosen())}. Non potrai cambiarla. Premi di nuovo per confermare.</p>`, false); } if (send({ t: 'answer', i: P.i, v, txt: api.chosen(), ...api.measured() })) api.feedback('', '<b>Diagnosi consegnata</b>', true); else lostMsg(); }); count(m.wait);
    }
    if (m.t === 'quote') {
      Object.assign(P, { i: P.n ?? 0, t1: Date.now() + m.left * 1000, live: true, T: 0 }); const o = m.q; api.pause(true); screen(`<div class="ch-top"><h2>Preventivo</h2></div><p class="ch-case">Un cliente deve riparare: ${esc(o.label.toLowerCase())}. Calcola quanto pagherà.</p><form class="ch-form" id="fQ"><table class="quote"><tbody>${o.parts.map(([n, p]) => `<tr><td>${esc(n)}</td><td class="n">${api.eur(p)}</td></tr>`).join('')}<tr><td>Tempo di riparazione</td><td class="n">${num(o.hours)} ore</td></tr><tr><td>Costo orario</td><td class="n">${api.eur(o.rate)}</td></tr><tr><td>IVA</td><td class="n">22%</td></tr></tbody></table><label>Manodopera, senza IVA (€)<input id="qM" inputmode="decimal" autocomplete="off"></label><label>Totale da pagare, IVA inclusa (€)<input id="qT" inputmode="decimal" autocomplete="off"></label><button class="main">Consegna la verifica</button></form>`);
      $('fQ').onsubmit = e => { e.preventDefault(); const man = api.parseEur($('qM').value), tot = api.parseEur($('qT').value), b = e.target.querySelector('button'); if ((isNaN(man) || isNaN(tot)) && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Manca un valore: consegni lo stesso?'; return; } if (!send({ t: 'quote', man: man || 0, tot: tot || 0 })) b.textContent = 'Collegamento perso: riprova tra poco'; };
    }
    if (m.t === 'left') { P.t1 = Date.now() + m.left * 1000; hud(); }
    if (m.t === 'done') wait(m.why ? 'Prova ritirata' : 'Verifica consegnata', `<p class="ch-case">${m.why === 'tempo scaduto' ? 'Il tempo è scaduto: vale quello che hai già consegnato.' : 'Le tue risposte sono arrivate al docente.'} Aspetta i risultati senza chiudere.</p>`);
    if (m.t === 'result') { P.stop = true; wait(`${m.tot} su 100`, `<p class="ch-case">Voto indicativo ${m.vote}. Preventivo ${m.q} su 10.${m.exits ? ` Uscite dalla pagina: ${m.exits}.` : ''}</p>${m.res.map((r, i) => `<h3>Guasto ${i + 1}: ${esc(r.label)}</h3><p>${r.ok ? 'Risposta giusta' : 'Risposta sbagliata'}, ${r.pts} punti su 90. ${esc(r.why)}</p>`).join('')}`); }
    if (m.t === 'pen') { P.score = m.score; if (m.left !== null) P.t1 = Date.now() + m.left * 1000; if (m.pen === 'time' && m.mode === 'race') lock(RULES.outTime, 'Uscita dalla pagina'); warn('Sei uscito dalla pagina', `Uscita ${m.n}${m.max ? ` di ${m.max}` : ''}. ${{ points: m.mode === 'exam' ? 'Hai perso mezzo voto.' : `Hai perso ${RULES.out} punti.`, time: m.mode === 'exam' ? 'Hai un minuto in meno.' : 'Non puoi rispondere per un minuto.', warn: 'Il docente è stato avvisato.' }[m.pen]}${m.max && m.n + 1 >= m.max ? ' Alla prossima la prova finisce.' : ''}`); }
    if (m.t === 'expelled') { clearTimeout(P.lk); document.querySelectorAll('.ch-warn,.ch-count').forEach(e => e.remove()); wait('La tua prova è finita', '<p class="ch-case">Hai lasciato la pagina troppe volte. Vale il punteggio fatto fin qui. Solo il docente può riammetterti: non chiudere questa pagina.</p>'); }
  }
  function lock(s, title) { clearTimeout(P.lk); const i = P.i, me = P, f = () => { if (P !== me || !P.live || P.i !== i || P.done) return; if (s <= 0) { api.unlock(); return api.feedback('bad', '<b>Riprova</b><p>Controlla i rilievi prima di rispondere.</p>', false); } api.feedback('bad', `<b>${title}</b><p>Puoi rispondere tra ${s--} secondi. Intanto misura.</p>`, true); P.lk = setTimeout(f, 1000); }; f(); }
  $('chOpen').onclick = () => home(); return { home, dentro: () => !!P, codice: () => P?.code, segnala: r => send({ t: 'segn', r }), domanda: () => P ? `${P.i === undefined ? 'in attesa' : `guasto ${P.i + 1} di ${P.n}`}, stanza ${P.code}` : '', auto: () => q.get('sfida') && home() };
}
