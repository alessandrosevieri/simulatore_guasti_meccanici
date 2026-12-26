// SEGNALA UN PROBLEMA: un pulsante sempre presente. File identico nei due simulatori: una modifica va copiata nell'altro.
// Ogni segnalazione parte da sola verso il foglio Google indicato in foglio.js. "Arrivata" compare solo quando il foglio ha confermato.
// Senza rete resta su questo dispositivo e riparte dopo. Nessun nome e nessun dato personale.
import { APP, FOGLIO, VERSIONE, MEMORIA } from './foglio.js';
const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), MAX = 700;
export const TIPI = ['Un dato o un risultato mi sembra sbagliato', 'Qualcosa non funziona', 'Un testo non si capisce', 'Ho una proposta'];
const CAMPI = { testo: MAX, caso: 90, dove: 400, parametri: 1200, valori: 1500, scelte: 2000, quando: 20, versione: 20, schermo: 20 };
/** codice del caso: uguale per tutte le segnalazioni nate nello stesso punto */
export const sigla = (...p) => p.filter(Boolean).map(x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase()).join('-').slice(0, 90);
/** nelle verifiche il guasto non si scrive: quattro caratteri ricavati dal testo del caso, sempre gli stessi per lo stesso caso */
export const impronta = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1048576).toString(32).padStart(4, '0').toUpperCase(); };
export const righe = o => Object.entries(o).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}: ${v}`).join('\n');

/** ultime scelte: si annotano i pulsanti premuti e le voci scelte, mai quello che si scrive nelle caselle */
const passi = [], CHIUSI = '#segBox,#segna,#role,.ch-over', ora = d => d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const annota = t => { t = t.replace(/\s+/g, ' ').trim().slice(0, 70); if (!t) return; if (passi.length && passi.at(-1)[1] === t) passi.at(-1)[2]++; else passi.push([ora(new Date()), t, 1]); if (passi.length > 20) passi.shift(); };
addEventListener('click', e => { const b = e.target.closest?.('button,summary'); if (b && !b.closest(CHIUSI)) annota(b.getAttribute('aria-label') || b.title || b.textContent); }, true);
addEventListener('change', e => { const s = e.target; if (s.closest?.(CHIUSI)) return; if (s.tagName === 'SELECT') annota(`Scelto: ${s.selectedOptions[0]?.textContent || ''}`); else if (s.type === 'range') annota(`${(s.closest('label')?.textContent || s.getAttribute('aria-label') || s.id).trim().slice(0, 40)}: ${s.value}`); }, true);

export function creaSegnalazioni(c) {
  let mem = null, corsa = null, foto = null, bozza = {};
  const buona = r => r && typeof r === 'object' && /^[a-z0-9]{12}$/.test(r.id) && TIPI.includes(r.tipo), taglia = r => { const o = { id: r.id, tipo: r.tipo, verifica: !!r.verifica, chi: r.chi === 'docente' ? 'docente' : 'studente' }; for (const [k, n] of Object.entries(CAMPI)) o[k] = String(r[k] ?? '').slice(0, n); return o; };
  const ferme = () => { if (mem) return mem; try { const v = JSON.parse(localStorage.getItem(MEMORIA)); return Array.isArray(v) ? v.filter(buona).map(taglia) : []; } catch { return []; } };
  const scrivi = L => { try { localStorage.setItem(MEMORIA, JSON.stringify(L.slice(-200))); mem = null; } catch { mem = L; } conta(); };
  const nuovoId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => 'abcdefghjkmnpqrstuvwxyz234567890'[b % 32]).join('');
  const quando = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`; };
  const box = document.createElement('dialog'); box.id = 'segBox'; box.setAttribute('aria-labelledby', 'segTit'); document.body.append(box);
  for (const e of ['keydown', 'keyup']) box.addEventListener(e, x => x.stopPropagation());                 // i tasti scritti qui non muovono la macchina
  const mostra = h => { box.innerHTML = `<div class="seg">${h}</div>`; if (!box.open) box.showModal(); box.scrollTop = 0; }, chiudi = () => { box.close(); $('segna').focus(); };
  const conta = () => { const n = ferme().length; $('segna').innerHTML = `Segnala un problema${n ? ` <small>(${n} da inviare)</small>` : ''}`; };
  const parte = r => `<details><summary>Che cosa parte insieme al testo</summary><dl>${[['Codice del caso', r.caso], ['Dove', r.dove], ['Parametri', r.parametri], ['Valori', r.valori], ['Ultime scelte', r.scelte], ['Versione e schermo', `${r.versione}, ${r.schermo}`]].map(([k, v]) => `<dt>${k}</dt><dd>${esc(v || 'niente')}</dd>`).join('')}</dl></details>`;
  function apri() {
    let p, ver = false; try { p = c.punto(); ver = c.verifica(); } catch { p = { caso: 'SITO-NON-PARTITO', dove: { Pagina: 'il simulatore non è partito', Avviso: $('load')?.textContent.trim() }, parametri: { Browser: navigator.userAgent }, valori: {} }; } foto = { verifica: ver, chi: c.docente() ? 'docente' : 'studente', caso: p.caso, dove: righe(p.dove), parametri: righe(p.parametri), valori: righe(p.valori), scelte: [...(p.scelte || []), ...(p.scelte?.length ? ['Ultimi comandi:'] : []), ...passi.map(([o, t, n]) => `${o} ${t}${n > 1 ? ` (${n} volte)` : ''}`)].join('\n'), versione: VERSIONE, schermo: `${innerWidth} x ${innerHeight}` }; const n = ferme().length;
    mostra(`<h2 id="segTit">Segnala un problema</h2><p>${foto.verifica ? 'Arriva da sola al docente. <b>Non toglie punti</b> e la prova resta com\'è. Il tempo continua a scorrere.' : 'Arriva da sola al docente. Il lavoro resta com\'è: dopo riprendi da qui.'}</p><label>Di che cosa si tratta?<select id="segT">${TIPI.map((t, i) => `<option value="${i}"${+bozza.tipo === i ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label>Che cosa vedi e che cosa ti aspettavi?<textarea id="segX" rows="4" maxlength="${MAX}">${esc(bozza.testo || '')}</textarea></label><p>Non scrivere nomi.</p><p role="alert" id="segErr"></p><button class="main" data-s="invia">Invia la segnalazione</button>${n ? `<button data-s="elenco">Non ancora arrivate: ${n}</button>` : ''}<button data-s="chiudi">Chiudi</button>${parte(foto)}`); $('segX').focus();
  }
  const attesa = () => { mostra('<h2 id="segTit">Invio in corso…</h2><p role="status">Bastano pochi secondi. Se chiudi, parte lo stesso.</p><button data-s="chiudi">Chiudi</button>'); box.querySelector('button').focus(); };
  const arrivata = n => { mostra(`<h2 id="segTit">${n > 1 ? `Arrivate: ${n} segnalazioni` : 'Segnalazione arrivata'}</h2><p role="status">Grazie. Il docente la legge e decide che cosa correggere.</p><button class="main" data-s="chiudi">Riprendi il lavoro</button>`); box.querySelector('button').focus(); };
  const nonArrivata = t => { mostra(`<h2 id="segTit">${t}</h2><p role="status">Manca la rete, o il foglio non risponde. È al sicuro su questo dispositivo e riparte da sola: non devi fare altro.</p><button class="main" data-s="riprova">Riprova adesso</button><button data-s="copia">Copia il testo, per consegnarlo a mano</button><button data-s="chiudi">Chiudi</button>`); box.querySelector('button').focus(); };
  /** manda quelle ferme. Il foglio scarta i doppioni: riprovare non fa danni. Si toglie solo ciò che il foglio ha confermato. */
  const spedisci = () => corsa ||= (async () => {
    let n = 0; try { for (let giro = 0; giro < 10 && FOGLIO; giro++) { const v = ferme().slice(0, 10); if (!v.length) break; const r = await fetch(FOGLIO, { method: 'POST', credentials: 'omit', body: JSON.stringify({ app: APP, segnalazioni: v }), signal: AbortSignal.timeout?.(25000) }), q = await r.json(), s = new Set(Array.isArray(q.ricevute) ? q.ricevute : []), k = v.filter(x => s.has(x.id)).length; if (!k) break; scrivi(ferme().filter(x => !s.has(x.id))); n += k; } } catch { /* senza rete restano qui: si riprova dopo */ } corsa = null; return n;
  })();
  const inAttesa = () => box.open && /^Invio/.test($('segTit')?.textContent), AZ = {
    chiudi, elenco: () => nonArrivata(`Non ancora arrivate: ${ferme().length}`),
    async invia() {
      const t = $('segX').value.trim(); if (t.length < 8) { $('segErr').textContent = 'Scrivi che cosa vedi: bastano poche parole.'; return $('segX').focus(); }
      const r = taglia({ ...foto, id: nuovoId(), tipo: TIPI[+$('segT').value], testo: t, quando: quando() }); scrivi([...ferme(), r]); bozza = {}; attesa(); if (corsa) await corsa; await spedisci(); if (!inAttesa()) return; ferme().some(x => x.id === r.id) ? nonArrivata('Salvata, ma non ancora arrivata') : arrivata(1);
    },
    async riprova() { attesa(); if (corsa) await corsa; const n = await spedisci(); if (!inAttesa()) return; ferme().length ? nonArrivata(`Non ancora arrivate: ${ferme().length}`) : arrivata(n); },
    copia(b) { c.copia(ferme().map(r => [`Segnalazione ${r.id}, ${APP}`, `Caso: ${r.caso}`, `${r.tipo}: ${r.testo}`, r.dove, r.parametri, r.valori].filter(Boolean).join('\n')).join('\n\n'), b); }
  };
  box.addEventListener('click', e => { if (e.target === box) return chiudi(); const b = e.target.closest('button'); if (b?.dataset.s) AZ[b.dataset.s](b); }); box.addEventListener('input', () => { if ($('segX')) bozza = { tipo: $('segT').value, testo: $('segX').value }; });
  $('segna').onclick = apri; const riparti = () => { if (ferme().length) spedisci(); }; addEventListener('online', riparti); setTimeout(riparti, 2500); setInterval(riparti, 90000); conta();
  return { apri };
}
