// RACCOLTA AUTOMATICA delle segnalazioni fatte fuori dalla stanza, con un modulo Google del docente.
// Tra gli apici va il "link precompilato" del modulo, con scritto cartella nella prima risposta e segnalazione nella seconda.
// Se resta vuoto non parte nulla: la segnalazione si copia e si consegna a mano. Il nome dello studente non viene mai inviato.
export const MODULO = '';

/** ricava indirizzo e campi dal link precompilato; null se il link manca o non è di un modulo Google */
export function leggiModulo(link) {
  try { const u = new URL(link); if (u.protocol !== 'https:' || u.hostname !== 'docs.google.com' || !/^\/forms\/d\/e\/[\w-]+\/viewform$/.test(u.pathname)) return null; const campo = v => [...u.searchParams].find(([k, x]) => /^entry\.\d+$/.test(k) && x.trim().toLowerCase() === v)?.[0], a = campo('cartella'), b = campo('segnalazione'); return a && b ? { url: u.origin + u.pathname.replace(/viewform$/, 'formResponse'), cartella: a, testo: b } : null; } catch { return null; }
}
/** Google non dice alla pagina se ha accettato la risposta: qui si sa solo se l'invio è partito */
export async function spedisci(m, cartella, testo) { await fetch(m.url, { method: 'POST', mode: 'no-cors', credentials: 'omit', body: new URLSearchParams({ [m.cartella]: cartella, [m.testo]: testo }) }); }
