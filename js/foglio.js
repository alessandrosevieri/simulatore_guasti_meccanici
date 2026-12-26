// Dove arrivano le segnalazioni di QUESTO simulatore. Ogni simulatore ha il suo foglio e il suo indirizzo.
// L'indirizzo serve solo ad aggiungere righe: da qui il foglio non si può leggere. Sul computer di chi sviluppa si usa un indirizzo finto.
const PROVA = ['localhost', '127.0.0.1'].includes(location.hostname);
export const APP = 'Banco diagnosi officina';          // deve essere uguale al nome scritto nel programma del foglio
export const VERSIONE = '2026-12-26';                  // da cambiare a ogni pubblicazione
export const MEMORIA = 'banco_da_mandare';
export const FOGLIO = PROVA ? '/foglio-prova' : 'https://script.google.com/macros/s/AKfycbyPAbdvi6Kv2rpKkLVpCtuIT2fvEKmgYZNb4Fax9FLxh6eLl4yfD7_WNloSZ3W8znrT/exec';
// Prima parte del codice del caso: argomento della lezione, oppure impianto della simulazione.
export const LEZ = ['MOTORE', 'OLIO', 'ACCENSIONE', 'INIEZIONE', 'TURBO', 'AVVIAMENTO', 'FRENI', 'CAMBIO', 'TRAZIONE', 'SOSPENSIONI', 'ABITACOLO', 'SCARICO', 'RETE', 'RADAR', 'ELETTRICA', 'TAGLIANDO'];
export const SIM = { engine: 'MOTORE', gear: 'CAMBIO', brakes: 'FRENI', susp: 'SOSPENSIONI', exhaust: 'SCARICO', cabin: 'ABITACOLO', fluids: 'CIRCUITI', feed: 'INIEZIONE', elec: 'AVVIAMENTO', hv: 'ELETTRICA', emis: 'EMISSIONI', trans: 'TRAZIONE', net: 'RETE', care: 'SERVIZIO' };
