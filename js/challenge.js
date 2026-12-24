// Sfida in classe: il browser del docente fa da arbitro e gli studenti si collegano direttamente a lui.
// PeerJS serve solo a farli incontrare: punteggi e soprannomi restano nei browser della classe.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), $ = id => document.getElementById(id);
const PRE = 'banco-officina-', LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ', WAIT = 3500, mm = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
export const RULES = { base: 500, speed: 500, order: [200, 100, 50], proof: 100, wrong: 100, lock: 15 };
export function roundPoints(t, T, place, wrong, proof) { return Math.max(0, Math.round(RULES.base + RULES.speed * Math.max(0, 1 - t / T) + (RULES.order[place] || 0) + (proof ? RULES.proof : 0) - wrong * RULES.wrong)); }
export function grades(list, mode, rounds) {      // list ordinata per punti
  const n = list.length; return list.map((p, i) => { if (mode === 'points') return Math.round(Math.min(10, 4 + 6 * p.score / (rounds * 1000)) * 2) / 2; const r = list.findIndex(q => q.score === p.score); return n < 2 ? 10 : Math.round((10 - 6 * r / (n - 1)) * 2) / 2; });
}

export function initChallenge(api) {
  let over = null, peer = null, H = null, P = null, tick = 0; const q = new URLSearchParams(location.search);
  const screen = html => { if (!over) { over = document.createElement('div'); over.className = 'ch-over'; over.setAttribute('role', 'dialog'); over.setAttribute('aria-label', 'Sfida in classe'); document.body.append(over); } over.innerHTML = `<div class="ch-box">${html}</div>`; over.scrollTop = 0; return over; };
  const close = () => { over?.remove(); over = null; }, act = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
  function quit() { clearInterval(tick); H = null; const p = P; P = null; peer?.destroy(); peer = null; close(); $('hud').hidden = true; document.querySelector('.ch-count')?.remove(); api.pause(false); if (p) api.leave(); }
  const load = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('./vendor/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); });
  // indirizzo di un server d'incontro proprio: ?broker=nome:porta/percorso
  const opts = () => { const b = q.get('broker'); if (!b) return {}; const [, host, port, path] = b.match(/^([^:/]+)(?::(\d+))?(\/.*)?$/) || []; const loc = /^(localhost|127\.)/.test(host || ''); return { host, port: +port || 443, path: path || '/', secure: !loc }; };
  const ERR = { 'peer-unavailable': 'Nessuna stanza con questo codice. Controlla le lettere e che il docente l\'abbia aperta.', 'browser-incompatible': 'Questo browser non permette il collegamento diretto.', 'unavailable-id': 'Codice già in uso: riprova.' };
  const errText = e => ERR[e?.type] || 'Collegamento non riuscito. Serve internet, il sito aperto da GitHub Pages e una rete scolastica che non blocchi i collegamenti diretti (WebRTC).';

  /* ---------- ingresso ---------- */
  function home(msg = '') {
    const code = (q.get('sfida') || '').toUpperCase().slice(0, 5);
    screen(`<div class="ch-top"><h2>Sfida in classe</h2><button id="chX">Chiudi</button></div>${msg ? `<p class="ch-err" role="alert">${esc(msg)}</p>` : ''}${api.teacher() ? '' : `<form class="ch-form" id="fS"><label>Codice della stanza<input id="cCode" type="text" maxlength="5" autocapitalize="characters" autocomplete="off" value="${esc(code)}"></label><label>Soprannome<input id="cName" type="text" maxlength="18" autocomplete="off"></label><button class="main">Entra</button></form>`}${!api.teacher() ? '' : `<form class="ch-form" id="fT"><div class="ck">${Object.entries(api.MODS).map(([k, n]) => `<label><input type="checkbox" value="${k}" checked>${n}</label>`).join('')}</div><label>Numero di guasti<select id="cN">${[1, 3, 5, 8, 10].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Tempo per ogni guasto<select id="cT"><option value="0">In base alla difficoltà del guasto</option><option value="3">3 minuti</option><option value="5">5 minuti</option><option value="8">8 minuti</option></select></label><label>Voto finale<select id="cV"><option value="rank">A classifica: 10 al primo, poi a scalare fino a 4</option><option value="points">Dal punteggio: chi risponde bene va bene, anche se è lento</option><option value="">Nessun voto, solo classifica</option></select></label><button class="main">Apri la stanza</button></form>`}`);
    act('chX', quit); if (!api.teacher()) $('fS').onsubmit = e => { e.preventDefault(); join($('cCode').value.trim().toUpperCase(), $('cName').value.trim()); };
    else $('fT').onsubmit = e => { e.preventDefault(); const mods = [...e.target.querySelectorAll('.ck input:checked')].map(i => i.value); if (!mods.length) return home('Scegli almeno un sistema.'); host({ mods, n: +$('cN').value, T: +$('cT').value, vote: $('cV').value }); };
  }
  const busy = t => { screen(`<h2>${t}</h2><button id="chX">Annulla</button>`); act('chX', quit); };

  /* ---------- docente ---------- */
  async function host(cfg) {
    busy('Apro la stanza…'); try { await load(); } catch { return home('Non riesco a caricare la libreria di collegamento.'); }
    const code = Array.from(crypto.getRandomValues(new Uint32Array(5)), v => LET[v % LET.length]).join('');
    H = { cfg, code, players: new Map(), i: -1, phase: 'lobby' }; const all = api.pool(cfg.mods), pick = []; while (pick.length < cfg.n && all.length) pick.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]); H.qs = pick.map(x => ({ ...x, seed: Math.floor(Math.random() * 2 ** 31), T: (cfg.T || x.minutes) * 60 }));
    peer = new window.Peer(PRE + code, opts()); const me = peer; let open = false; const late = setTimeout(() => { if (!open && peer === me) { quit(); home(errText()); } }, 15000);
    peer.on('open', () => { open = true; clearTimeout(late); api.pause(true); lobby(); }); peer.on('error', e => { if (!open) { clearTimeout(late); quit(); home(errText(e)); } }); peer.on('disconnected', () => { if (peer === me && !me.destroyed) setTimeout(() => peer === me && !me.destroyed && me.reconnect(), 1500); });
    peer.on('connection', c => { c.on('data', m => H && fromPlayer(c, m)); c.on('close', () => { if (!H) return; for (const p of H.players.values()) if (p.c === c) { p.c = null; refresh(); } }); });
    tick = setInterval(() => { if (!H) return; for (const p of H.players.values()) if (p.c && Date.now() - p.seen > 12000) { p.c = null; refresh(); } if (H.phase === 'round') { const left = H.qs[H.i].T - (Date.now() - H.t0) / 1000, e = $('hT'); if (e) { e.textContent = mm(Math.min(left, H.qs[H.i].T)); e.classList.toggle('late', left < 30); } if (left <= 0) endRound(); } }, 250);
  }
  const say = (p, m) => { if (p.c?.open) p.c.send(m); }, board = () => [...H.players.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'it')), rankOf = p => 1 + board().filter(x => x.score > p.score).length;
  const roundMsg = p => ({ t: 'round', i: H.i, n: H.qs.length, q: H.qs[H.i], left: H.qs[H.i].T - (Date.now() - H.t0) / 1000, done: !!p.done, wrong: p.wrong, score: p.score });
  function fromPlayer(c, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'join') {
      const key = String(m.key).slice(0, 40); let p = H.players.get(key);
      if (!p) { if (H.players.size >= 60) return; const base = String(m.name || '').trim().slice(0, 18) || 'Studente'; let name = base, k = 2; while ([...H.players.values()].some(x => x.name.toLowerCase() === name.toLowerCase())) name = `${base} ${k++}`; p = { key, name, score: 0, right: 0, wrong: 0, time: 0 }; H.players.set(key, p); }
      p.c = c; p.seen = Date.now(); say(p, { t: 'in', name: p.name, score: p.score }); if (H.phase === 'round') say(p, roundMsg(p)); return refresh();
    }
    const p = [...H.players.values()].find(x => x.c === c); if (!p) return; p.seen = Date.now();
    if (m.t === 'answer' && H.phase === 'round' && m.i === H.i && !p.done) {
      const r = H.qs[H.i], t = Math.max(0, (Date.now() - H.t0) / 1000); if (t > r.T) return; if (p.until > Date.now()) return;
      if (m.v === r.id) { const place = [...H.players.values()].filter(x => x.done).length; p.done = { t, pts: roundPoints(t, r.T, place, p.wrong, !!m.proof), place }; p.score += p.done.pts; p.right++; p.time += t; say(p, { t: 'ok', pts: p.done.pts, place: place + 1, score: p.score, proof: !!m.proof }); }
      else { p.wrong++; p.until = Date.now() + (RULES.lock - 1) * 1000; say(p, { t: 'no', lock: RULES.lock }); }
      refresh(); if ([...H.players.values()].filter(x => x.c).every(x => x.done)) setTimeout(() => H?.phase === 'round' && endRound(), 900);
    }
  }
  function refresh() { if (H.phase === 'lobby') { const e = $('hN'); if (e) { e.innerHTML = names(); $('hGo').disabled = !H.players.size; $('hC').textContent = H.players.size; } } else if (H.phase === 'round') { const e = $('hB'); if (e) e.innerHTML = live(); } }
  const names = () => [...H.players.values()].map(p => `<span class="${p.c ? '' : 'gone'}">${esc(p.name)}</span>`).join('') || '<p>Nessuno, per ora.</p>';
  const live = () => `<tbody>${board().map((p, i) => `<tr class="${i ? '' : 'first'}"><td class="n">${rankOf(p)}</td><td>${esc(p.name)}${p.c ? '' : ' (scollegato)'}</td><td>${p.done ? `risolto in ${mm(p.done.t)}` : p.wrong ? `${p.wrong} ${p.wrong > 1 ? 'errori' : 'errore'}` : 'sta cercando'}</td><td class="n">${p.score}</td></tr>`).join('')}</tbody>`;
  function lobby() {
    const url = new URL(location.href); url.hash = ''; url.searchParams.set('sfida', H.code); screen(`<div class="ch-top"><h2>Codice della stanza</h2><button id="chX">Chiudi la sfida</button></div><div class="ch-code">${H.code}</div><p>Aprite il simulatore, premete "Entra in una sfida" e scrivete il codice. Usate un soprannome, non il nome completo.</p><button id="hL">Copia il link per gli studenti</button><h3>Collegati: <span id="hC">0</span></h3><div class="ch-names" id="hN">${names()}</div><p>${H.qs.length} ${H.qs.length > 1 ? 'guasti' : 'guasto'}. Risposta giusta ${RULES.base} punti, fino a ${RULES.speed} per la velocità, ${RULES.order.join(', ')} ai primi tre, ${RULES.proof} a chi ha misurato davvero l'anomalia. Ogni errore toglie ${RULES.wrong} punti e blocca per ${RULES.lock} secondi.</p><div class="ch-act"><button id="hGo" class="main" disabled>Via!</button></div>`);
    act('hL', e => api.copy(url.href, e.target)); act('hGo', next); act('chX', () => quit());
  }
  function next() {
    H.i++; H.phase = 'round'; H.t0 = Date.now() + WAIT; for (const p of H.players.values()) Object.assign(p, { done: null, wrong: 0, until: 0 }); for (const p of H.players.values()) say(p, { ...roundMsg(p), wait: WAIT }); const r = H.qs[H.i];
    screen(`<div class="ch-top"><h2>Guasto ${H.i + 1} di ${H.qs.length}: ${api.MODS[r.mod].toLowerCase()}</h2><div class="ch-time" id="hT">${mm(r.T)}</div></div><p class="ch-case">${esc(r.text)}</p><table id="hB">${live()}</table><div class="ch-act"><button id="hE">Chiudi questo guasto</button><button id="chX">Chiudi la sfida</button></div>`); act('hE', endRound); act('chX', () => quit());
  }
  function endRound() {
    if (H.phase !== 'round') return; H.phase = 'pause'; const r = H.qs[H.i], last = H.i === H.qs.length - 1, b = board(); for (const p of H.players.values()) say(p, { t: 'end', label: r.label, why: r.why, pts: p.done?.pts || 0, score: p.score, rank: rankOf(p), of: b.length, last });
    if (last) return final(); screen(`<h2>Era: ${esc(r.label)}</h2><p class="ch-case">${esc(r.why)}</p><table>${live().replaceAll('sta cercando', 'non risolto')}</table><div class="ch-act"><button id="hG" class="main">Prossimo guasto</button><button id="chX">Chiudi la sfida</button></div>`); act('hG', next); act('chX', () => quit());
  }
  function final() {
    const r = H.qs.at(-1), b = board(), v = H.cfg.vote ? grades(b, H.cfg.vote, H.qs.length) : null, f = x => String(x).replace('.', ','); b.forEach((p, i) => say(p, { t: 'final', rank: rankOf(p), of: b.length, score: p.score, right: p.right, n: H.qs.length, vote: v ? f(v[i]) : '' }));
    screen(`<h2>Classifica finale</h2><table><thead><tr><th class="n">Posto</th><th>Nome</th><th class="n">Risolti</th><th class="n">Punti</th>${v ? '<th class="n">Voto</th>' : ''}</tr></thead><tbody>${b.map((p, i) => `<tr class="${i ? '' : 'first'}"><td class="n">${rankOf(p)}</td><td>${esc(p.name)}</td><td class="n">${p.right} su ${H.qs.length}</td><td class="n">${p.score}</td>${v ? `<td class="n">${f(v[i])}</td>` : ''}</tr>`).join('')}</tbody></table><p>L'ultimo guasto era: ${esc(r.label)}. La classifica non viene salvata: copiala prima di chiudere.</p><div class="ch-act"><button id="hK" class="main">Copia la classifica</button><button id="chX">Chiudi</button></div>`);
    act('hK', e => api.copy(['Posto\tNome\tRisolti\tPunti' + (v ? '\tVoto' : ''), ...b.map((p, i) => [rankOf(p), p.name, p.right, p.score, ...(v ? [f(v[i])] : [])].join('\t'))].join('\n'), e.target)); act('chX', () => quit()); H.phase = 'final';
  }
  addEventListener('beforeunload', e => { if (H && H.phase !== 'final') e.preventDefault(); });

  /* ---------- studente ---------- */
  const key = () => { try { let k = sessionStorage.getItem('sfida'); if (!k) sessionStorage.setItem('sfida', k = crypto.randomUUID()); return k; } catch { return key.k ||= String(Math.random()); } };
  async function join(code, name) {
    if (!/^[A-Z]{5}$/.test(code)) return home('Il codice è di 5 lettere.'); if (!name) return home('Scrivi un soprannome.'); busy('Mi collego…'); try { await load(); } catch { return home('Non riesco a caricare la libreria di collegamento.'); }
    P = { code, name, score: 0, in: false }; const me = P; peer = new window.Peer(opts()); const pr = peer; setTimeout(() => { if (P === me && !me.in) { P = null; quit(); home(errText()); } }, 20000);
    const link = () => { if (P !== me || pr.destroyed) return; const c = me.c = pr.connect(PRE + code, { reliable: true }); c.on('open', () => c.send({ t: 'join', name, key: key() })); c.on('data', m => P === me && me.c === c && fromHost(m)); c.on('close', () => { if (P === me && me.c === c && !me.end) { hud('Collegamento perso, riprovo…'); setTimeout(link, 2000); } }); };
    pr.on('open', link); pr.on('disconnected', () => { if (P === me && !pr.destroyed) setTimeout(() => P === me && !pr.destroyed && pr.reconnect(), 1500); }); pr.on('error', e => { if (P !== me) return; if (!me.in) { P = null; quit(); home(errText(e)); } else if (e.type === 'peer-unavailable') setTimeout(link, 3000); });
    tick = setInterval(() => { if (P !== me) return; if (++me.k % 16 === 0 && me.c?.open) me.c.send({ t: 'ping' }); if (me.t1) hud(); }, 250); me.k = 0;
  }
  function hud(msg) { const h = $('hud'); h.hidden = false; const left = (P.t1 - Date.now()) / 1000; h.innerHTML = msg ? `<span>${msg}</span>` : `<span>Guasto ${P.i + 1} di ${P.n}</span><b>${P.done ? 'risolto' : mm(Math.min(left, P.T))}</b><span>${P.score} punti</span>`; }
  const wait = (t, p = '') => { screen(`<h2>${t}</h2>${p}<div class="ch-act"><button id="chX">Esci</button></div>`); act('chX', quit); };
  function fromHost(m) {
    if (m.t === 'in') { P.in = true; P.name = m.name; P.score = m.score; if (!P.t1) wait(`Ci sei, ${esc(m.name)}`, '<p class="ch-case">Aspetta il via del docente.</p>'); }
    if (m.t === 'round') {
      const fresh = P.i !== m.i; Object.assign(P, { i: m.i, n: m.n, T: m.q.T, t1: Date.now() + m.left * 1000, done: m.done, score: m.score }); if (!fresh) return hud(); close(); api.pause(false);
      api.play(m.q, (v, proof) => { if (P?.c?.open) P.c.send({ t: 'answer', i: P.i, v, proof }); else hud('Collegamento perso, riprovo…'); });
      if (m.wait) { const d = document.createElement('div'); d.className = 'ch-count'; document.body.append(d); const z = Date.now() + m.wait, f = () => { const s = Math.ceil((z - Date.now()) / 1000); if (s <= 0 || !P) return d.remove(); d.textContent = s; setTimeout(f, 100); }; f(); }
    }
    if (m.t === 'ok') { P.done = true; P.score = m.score; api.feedback('good', `<b>Giusto! ${m.pts} punti</b><p>Sei ${m.place}° a risolverlo.${m.proof ? '' : ' Non hai misurato l\'anomalia: hai perso il bonus.'} Aspetta gli altri.</p>`, true); }
    if (m.t === 'no') { let s = m.lock; const i = P.i, f = () => { if (!P || P.i !== i || P.t1 === 0) return; if (s <= 0) { api.unlock(); return api.feedback('bad', '<b>Riprova</b><p>Controlla i rilievi prima di rispondere.</p>', false); } api.feedback('bad', `<b>Sbagliato: 100 punti in meno</b><p>Puoi riprovare tra ${s--} secondi. Intanto misura.</p>`, true); P.lk = setTimeout(f, 1000); }; f(); }
    if (m.t === 'end') { clearTimeout(P.lk); P.t1 = 0; P.score = m.score; $('hud').hidden = true; api.pause(true); wait(m.pts ? `+${m.pts} punti` : 'Tempo scaduto', `<p class="ch-case">Era: ${esc(m.label)}. Sei ${m.rank}° su ${m.of}, con ${m.score} punti.</p><p>${esc(m.why)}</p>`); }
    if (m.t === 'final') { P.end = true; wait(`${m.rank}° su ${m.of}`, `<p class="ch-case">${m.score} punti, ${m.right} ${m.right === 1 ? 'guasto risolto' : 'guasti risolti'} su ${m.n}.${m.vote ? ` Voto ${m.vote}.` : ''}</p>`); }
  }
  $('chOpen').onclick = () => home(); return { home, auto: () => q.get('sfida') && home() };
}
