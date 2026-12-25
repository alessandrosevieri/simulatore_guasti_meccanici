// Quadro strumenti analogico: lo stesso disegno appare in basso sullo schermo e sul cruscotto 3D.
const TAU = Math.PI * 2, A0 = Math.PI * .75, SW = Math.PI * 1.5;
const lampBody = g => { g.beginPath(); g.moveTo(1, -9); g.quadraticCurveTo(13, -8, 13, 0); g.quadraticCurveTo(13, 8, 1, 9); g.closePath(); g.stroke(); };
const icon = {                                // simboli disegnati a tratto, 40x40 centrati
  serv: g => { g.beginPath(); g.arc(-8, -7, 5, Math.PI * .75, Math.PI * 1.75, true); g.moveTo(-4, -4); g.lineTo(9, 9); g.stroke(); g.beginPath(); g.arc(10, 10, 2.4, 0, TAU); g.stroke(); },
  srs: g => { g.beginPath(); g.arc(-5, -9, 3, 0, TAU); g.moveTo(-6, -4); g.lineTo(-9, 6); g.lineTo(2, 7); g.lineTo(5, 13); g.moveTo(-6, -2); g.lineTo(4, 1); g.stroke(); g.beginPath(); g.arc(8, -3, 5.5, 0, TAU); g.stroke(); },
  adas: g => { g.strokeRect(-6, -8, 12, 7); g.beginPath(); g.moveTo(-9, -1); g.lineTo(9, -1); g.moveTo(-11, 12); g.lineTo(-7, 4); g.moveTo(11, 12); g.lineTo(7, 4); g.moveTo(0, 4); g.lineTo(0, 7); g.moveTo(0, 10); g.lineTo(0, 12); g.stroke(); },
  bulb: g => { g.beginPath(); g.arc(0, -2, 8, Math.PI * .8, Math.PI * .2); g.lineTo(4, 9); g.lineTo(-4, 9); g.closePath(); g.moveTo(-3, 12); g.lineTo(3, 12); g.stroke(); txt(g, '!', 11); },
  beam: g => { lampBody(g); g.beginPath(); for (const y of [-7, -2.5, 2.5, 7]) { g.moveTo(-3, y); g.lineTo(-14, y); } g.stroke(); }, low: g => { lampBody(g); g.beginPath(); for (const y of [-7, -2.5, 2.5, 7]) { g.moveTo(-3, y - 2); g.lineTo(-13, y + 2); } g.stroke(); }, turn: g => { g.beginPath(); g.moveTo(-13, 0); g.lineTo(-1, -10); g.lineTo(-1, -4); g.lineTo(12, -4); g.lineTo(12, 4); g.lineTo(-1, 4); g.lineTo(-1, 10); g.closePath(); g.fill(); },
  mil: g => { g.strokeRect(-9, -5, 17, 13); g.beginPath(); g.moveTo(-5, -5); g.lineTo(-5, -10); g.lineTo(4, -10); g.moveTo(8, -1); g.lineTo(13, -4); g.lineTo(13, 8); g.lineTo(8, 5); g.moveTo(-9, 1); g.lineTo(-14, 1); g.moveTo(-14, -4); g.lineTo(-14, 6); g.stroke(); },
  oil: g => { g.beginPath(); g.moveTo(-14, -3); g.lineTo(-8, 8); g.lineTo(6, 8); g.lineTo(15, -3); g.lineTo(4, 0); g.lineTo(4, -3); g.closePath(); g.moveTo(-5, -3); g.lineTo(-5, -8); g.moveTo(-9, -8); g.lineTo(-1, -8); g.stroke(); },
  temp: g => { g.beginPath(); g.arc(0, 5, 4, 0, TAU); g.moveTo(-2, 1); g.lineTo(-2, -12); g.lineTo(2, -12); g.lineTo(2, 1); g.moveTo(2, -8); g.lineTo(7, -8); g.moveTo(2, -3); g.lineTo(7, -3); g.moveTo(-14, 11); g.quadraticCurveTo(-9, 7, -5, 11); g.moveTo(5, 11); g.quadraticCurveTo(9, 7, 14, 11); g.stroke(); },
  bat: g => { g.strokeRect(-13, -6, 26, 15); g.beginPath(); g.moveTo(-9, -9); g.lineTo(-4, -9); g.moveTo(4, -9); g.lineTo(9, -9); g.moveTo(-9, 1); g.lineTo(-3, 1); g.moveTo(3, 1); g.lineTo(9, 1); g.moveTo(6, -2); g.lineTo(6, 4); g.stroke(); },
  brake: g => { g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.moveTo(-9, -10); g.arc(0, 0, 14, Math.PI * 1.25, Math.PI * .75, true); g.moveTo(9, -10); g.arc(0, 0, 14, -Math.PI * .25, Math.PI * .25); g.moveTo(0, -5); g.lineTo(0, 1.5); g.moveTo(0, 4); g.lineTo(0, 5.4); g.stroke(); },
  abs: g => { g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke(); txt(g, 'ABS', 9); }, gear: g => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 13 : 10; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.stroke(); txt(g, '!', 14); },
  eps: g => { g.beginPath(); g.arc(-3, 0, 10, 0, TAU); g.moveTo(-13, 0); g.lineTo(7, 0); g.moveTo(-3, 0); g.lineTo(-3, 10); g.moveTo(13, -8); g.lineTo(13, 3); g.moveTo(13, 7); g.lineTo(13, 8.5); g.stroke(); },
  dpf: g => { g.strokeRect(-9, -7, 18, 14); g.beginPath(); g.moveTo(-15, 0); g.lineTo(-9, 0); g.moveTo(9, 0); g.lineTo(15, 0); g.stroke(); for (const [x, y] of [[-4, -3], [2, -1], [-2, 3], [5, 3], [5, -4]]) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); } }
};
function txt(g, s, px) { g.font = `700 ${px}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, .5); }
const LAMPS = [['serv', '#ffb21a'], ['turn', '#3ddc62'], ['low', '#3ddc62'], ['beam', '#4a9cff'], ['srs', '#ff4433'], ['adas', '#ffb21a'], ['bulb', '#ffb21a'], ['mil', '#ffb21a'], ['gear', '#ffb21a'], ['dpf', '#ffb21a'], ['abs', '#ffb21a'], ['eps', '#ff4433'], ['brake', '#ff4433'], ['oil', '#ff4433'], ['temp', '#ff4433'], ['bat', '#ff4433']];

function face(W, H, d) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, W, H);
  const dial = (x, y, r, max, step, sub, red, fmt, unit) => {
    const q = g.createRadialGradient(x, y - r * .3, r * .1, x, y, r); q.addColorStop(0, '#24282b'); q.addColorStop(1, '#0d0f10'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    const m = g.createLinearGradient(x, y - r, x, y + r); m.addColorStop(0, '#eef1f2'); m.addColorStop(.5, '#6d7376'); m.addColorStop(1, '#c2c7c9'); g.strokeStyle = m; g.lineWidth = r * .045; g.stroke();
    if (red) { g.strokeStyle = '#d9301f'; g.lineWidth = r * .06; g.beginPath(); g.arc(x, y, r * .86, A0 + SW * red / max, A0 + SW); g.stroke(); }
    const n = Math.round(max / sub); for (let i = 0; i <= n; i++) { const v = i * sub, a = A0 + SW * v / max, big = Math.abs(v / step - Math.round(v / step)) < .001, k = big ? .74 : .81; g.strokeStyle = red && v >= red ? '#ff6a58' : '#f2f4f3'; g.lineWidth = big ? r * .026 : r * .012; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .89, y + Math.sin(a) * r * .89); g.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); g.stroke(); if (big) { g.fillStyle = '#f2f4f3'; g.font = `600 ${r * .135}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(fmt(v), x + Math.cos(a) * r * .59, y + Math.sin(a) * r * .59); } }
    g.fillStyle = '#aab1b3'; g.font = `${r * .1}px Arial, sans-serif`; g.textAlign = 'center'; g.fillText(unit, x, y - r * .27);
  };
  const r = H * .465; dial(H * .5, H * .5, r, d ? 6 : 8, 1, .25, d ? 4.5 : 6.5, v => v, 'giri/min x1000'); dial(W - H * .5, H * .5, r, 220, 20, 10, 0, v => v, 'km/h');
  // strumenti piccoli: temperatura senza numeri, come su quasi tutte le auto
  const small = (x, a, b, ra, rb) => { const y = H * .42, R = H * .155; g.lineWidth = 5; g.strokeStyle = '#565d61'; g.beginPath(); g.arc(x, y, R, Math.PI, TAU); g.stroke(); g.strokeStyle = '#d9301f'; g.beginPath(); g.arc(x, y, R, Math.PI * (1 + ra), Math.PI * (1 + rb)); g.stroke(); g.fillStyle = '#dfe3e3'; g.font = `600 ${H * .055}px Arial, sans-serif`; g.textAlign = 'center'; g.fillText(a, x - R, y + H * .055); g.fillText(b, x + R, y + H * .055); };
  small(W * .5 - H * .2, 'C', 'H', .86, 1); small(W * .5 + H * .2, 'E', 'F', 0, .14); return c;
}
const cache = {};
export function drawCluster(g, W, H, s) {
  const key = W + '|' + H + '|' + !!s.diesel; g.drawImage(cache[key] ||= face(W, H, s.diesel), 0, 0);
  const needle = (x, y, r, a, w = .035) => { g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = '#ff5a2b'; g.beginPath(); g.moveTo(-r * .18, -r * w); g.lineTo(r, -r * .008); g.lineTo(r, r * .008); g.lineTo(-r * .18, r * w); g.closePath(); g.fill(); g.restore(); g.fillStyle = '#1c1f21'; g.beginPath(); g.arc(x, y, r * .13, 0, TAU); g.fill(); g.strokeStyle = '#555c60'; g.lineWidth = 2; g.stroke(); };
  const c1 = v => Math.max(0, Math.min(1, v)); needle(H * .5, H * .5, H * .37, A0 + SW * c1(s.rpm / (s.diesel ? 6000 : 8000))); needle(W - H * .5, H * .5, H * .37, A0 + SW * c1((s.kmh || 0) / 220));
  // la lancetta della temperatura resta a metà tra 75 e 105 °C
  const T = s.T, f = !s.on ? 0 : T < 75 ? (T - 40) / 35 * .5 : T < 105 ? .5 : .5 + (T - 105) / 22 * .5; needle(W * .5 - H * .2, H * .42, H * .14, Math.PI * (1 + c1(f)), .06); needle(W * .5 + H * .2, H * .42, H * .14, Math.PI * (1 + (s.on ? .62 : 0)), .06);
  // display centrale
  const dw = H * .74, dx = W / 2 - dw / 2, dy = H * .54, dh = H * .17; g.fillStyle = s.on ? '#11201f' : '#0e1011'; g.fillRect(dx, dy, dw, dh); g.strokeStyle = '#33393c'; g.lineWidth = 2; g.strokeRect(dx, dy, dw, dh); if (s.on) { g.fillStyle = '#8fe8d6'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `600 ${H * .1}px Arial, sans-serif`; g.fillText(s.text || '', W / 2, dy + dh * .54, dw - 10); }
  const lit = LAMPS.filter(([k]) => s.lamps?.[k] !== undefined), st = Math.min(H * .165, (W - H * 2 + H * .3) / lit.length), y = H * .88, k = H / 300;
  lit.forEach(([n, col], i) => { const on = s.lamps[n]; g.save(); g.translate(W / 2 + (i - (lit.length - 1) / 2) * st, y); g.scale(k * 1.12, k * 1.12); g.strokeStyle = g.fillStyle = on ? col : '#2b3033'; g.lineWidth = 2.3; g.lineJoin = 'round'; if (on) { g.shadowColor = col; g.shadowBlur = 12; } icon[n](g); g.restore(); });
}
