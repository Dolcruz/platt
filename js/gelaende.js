// Feld: Höhen, Wege rundherum, Hindernisse und der kürzeste Weg zum Feuer (Dijkstra auf einem Meterraster). feld(i) wechselt die Kulisse.
import { clamp, mix, noise, rng, sst } from './hilfe.js';
import { FELD } from './stoff.js';
import { KULISSEN } from './kulissen.js';
const G2 = Math.PI / 180; export let K = KULISSEN[0], TORE = [], WEGE = [], STEGE = [], BAEUME = [], ZIER = null, PLAETZE = [], WIPPEN = []; // TORE: Winkel der sechs Wege, 0 = +x, 90 = +z
export const tor = i => ({ x: WEGE[i][0][0], z: WEGE[i][0][1], a: TORE[i] });
const dreh = a => Math.atan2(Math.sin(a), Math.cos(a));
export function wegAbstand(x, z) { let d = 99; for (const w of WEGE) for (let k = 0; k < w.length - 1; k++) { const [ax, az] = w[k], [bx, bz] = w[k + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); d = Math.min(d, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2); } return Math.sqrt(d); }
const steg = (x, z, b = 1.12) => { for (const a of STEGE) { const u = x * Math.cos(a) + z * Math.sin(a); if (u > 7.6 && u < 13.2 && Math.abs(-x * Math.sin(a) + z * Math.cos(a)) < b) return u - K.graben.r; } return null; };
export const imGraben = (x, z, rand = 0) => { const g = K.graben; if (!g) return false; return Math.abs(Math.hypot(x, z) - g.r) < g.b + rand && steg(x, z) === null; };
export const aufEis = (x, z, rand = 0) => { const e = K.eis; return !!e && ((x - e.x) / (e.a + rand)) ** 2 + ((z - e.z) / (e.b + rand)) ** 2 < 1; };
const HR = FELD + 1, HN = 129, HF = new Float32Array(HN * HN); // Höhen im Raster, damit Abfragen im Spiel billig sind
export const roh = (x, z, w = wegAbstand(x, z)) => {
  const r = Math.hypot(x, z), h = K.huegel; let y = (h * noise(x * .13 + K.saat, 1, z * .13) + (K.halm ? .03 : .1) * noise(x * .5, 2, z * .5) + (K.halm ? .008 : .035) * noise(x * 1.6, 3, z * 1.6)) * sst(1.5, 7, r) - (K.halm ? 0 : .06) * sst(1.2, .4, w) * sst(1.5, 5, r);
  if (K.graben) { const g = K.graben, d = Math.abs(r - g.r); y *= sst(g.b + .3, g.b + 3, d); y -= .95 * sst(g.b + .45, g.b - .55, d); }
  if (K.eis) { const e = K.eis, d = Math.sqrt(((x - e.x) / e.a) ** 2 + ((z - e.z) / e.b) ** 2); y = mix(-.13, y + .12 * sst(1.35, 1.02, d), sst(.96, 1.12, d)); }
  return y - .35 * sst(FELD - 1.4, FELD, r);
};
export function vorbereiten() { for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) HF[i + j * HN] = roh((i / (HN - 1) * 2 - 1) * HR, (j / (HN - 1) * 2 - 1) * HR); }
export function boden(x, z) { const u = clamp((x / HR + 1) / 2 * (HN - 1), 0, HN - 1.001), v = clamp((z / HR + 1) / 2 * (HN - 1), 0, HN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, h = i + j * HN; return mix(mix(HF[h], HF[h + 1], a), mix(HF[h + HN], HF[h + HN + 1], a), b); }
export function hoehe(x, z) { if (Math.hypot(x, z) > FELD + .1) return -1.25; const h = boden(x, z); if (STEGE.length) { const u = steg(x, z); if (u !== null) return Math.max(h, .36 * (1 - (u / 2.6) ** 2)); } return h; }

export function feld(n) { // Kulisse n auslegen
  K = KULISSEN[n]; TORE = K.tore.map(g => g * G2); STEGE = (K.stege || []).map(g => g * G2);
  WEGE = TORE.map((a, i) => Array.from({ length: 30 }, (_, k) => { const t = k / 29, r = mix(FELD + .4, 1.6, t); if (K.stege) { const b = STEGE[K.ziel[i]], d = dreh(b - a), w = sst(FELD, 14.2, r), ruhig = sst(13.4, 17, r) + sst(7.4, 4.5, r), q = a + d * w + (K.schwung * Math.sin(r * .55 + i * 1.9) + .03 * Math.sin(r * 2)) * ruhig; return [Math.cos(q) * r, Math.sin(q) * r]; } const b = a + K.schwung * Math.sin(t * 4.6 + i * 1.9) * Math.sin(t * Math.PI) + .1 * Math.sin(t * 11 + i); return [Math.cos(b) * r, Math.sin(b) * r]; }));
  // Wippen: Lineal auf Radiergummi. Das eine Ende liegt auf dem Weg, aufs andere haut man drauf
  WIPPEN = (K.wippen || []).map(i => { const w = WEGE[i], k = w.findIndex(p => Math.hypot(p[0], p[1]) < 8.8), [x, z] = w[k], dx = w[k + 1][0] - w[k - 1][0], dz = w[k + 1][1] - w[k - 1][1], l = Math.hypot(dx, dz); let b = null, m = -1; for (const s of [1, -1]) { const nx = -dz / l * s, nz = dx / l * s, d = wegAbstand(x + nx * 4.4, z + nz * 4.4); if (d > m) { m = d; b = { x: x + nx * 2.25, z: z + nz * 2.25, ax: x + nx * .1, az: z + nz * .1, bx: x + nx * 4.4, bz: z + nz * 4.4, nx, nz }; } } return b; });
  const r = rng(K.saat), o = [], frei = (x, z, d) => !imGraben(x, z, d) && !aufEis(x, z, d) && WIPPEN.every(w => { const u = clamp((x - w.x) * w.nx + (z - w.z) * w.nz, -2.3, 2.3); return Math.hypot(x - w.x - w.nx * u, z - w.z - w.nz * u) > .9 + d; }) && !STEGE.some(a => { const u = x * Math.cos(a) + z * Math.sin(a); return u > 5 && u < 16 && Math.abs(-x * Math.sin(a) + z * Math.cos(a)) < 2.6; });
  for (let t = 0; t < 1400 && o.length < K.bN; t++) { const a = r() * 6.283, R = mix(14.5, FELD - 1.3, Math.sqrt(r())), x = Math.cos(a) * R, z = Math.sin(a) * R; if (wegAbstand(x, z) < 2 || o.some(b => Math.hypot(b.x - x, b.z - z) < 3.1) || !frei(x, z, 1.6)) continue; o.push({ x, z, s: (.85 + r() * .75) * (K.bGr || 1), ry: r() * 6, v: o.length % 2 }); }
  // Zierstück (Christbaum) an der ruhigsten Stelle nahe am Feuer, Kugeln neben den Wegen
  ZIER = null; const platz = (R0, R1, gut) => { let b = null, m = -1e9; for (let i = 0; i < 240; i++) { const a = i / 240 * 6.283, R = mix(R0, R1, (i * 7 % 10) / 10), x = Math.cos(a) * R, z = Math.sin(a) * R; if (!frei(x, z, 1.2) || o.some(b => Math.hypot(b.x - x, b.z - z) < 2.5)) continue; const g = gut(x, z, wegAbstand(x, z)); if (g > m) { m = g; b = { x, z }; } } return b; };
  if (K.zier) { const p = platz(6, 7.5, (x, z, w) => w - (z > 0 ? 1.4 : 0)); ZIER = { ...p, s: 1.35, ry: .6, v: 9, zier: true }; o.push(ZIER); } BAEUME = o; PLAETZE = []; for (let i = 0; i < 3; i++) PLAETZE.push(platz(6.4, 9, (x, z, w) => -Math.abs(w - 1.35) * 3 + Math.min(...[...PLAETZE.map(q => Math.hypot(q.x - x, q.z - z)), 9]) * .45));
}

// Wegfeld
export const G = 52, off = G / 2; const cost = new Float32Array(G * G), dist = new Float32Array(G * G), dx = new Float32Array(G * G), dz = new Float32Array(G * G), base = new Float32Array(G * G);
const ce = i => i - off + .5;
export function grundkosten() { for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = ce(i), z = ce(j), r = Math.hypot(x, z), w = wegAbstand(x, z); base[i + j * G] = r > FELD + .6 || imGraben(x, z, .25) ? 1e6 : mix(1, 2.1, sst(.8, 1.9, w)) + (r > FELD - .8 && w > 1.3 ? 6 : 0); } for (const b of BAEUME) for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) if (Math.hypot(ce(i) - b.x, ce(j) - b.z) < .85) base[i + j * G] = 1e6; }
export function wegfeld(tuerme, zaeune) {
  cost.set(base); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = ce(i), z = ce(j), k = i + j * G; for (const t of tuerme) { const d = Math.hypot(x - t.x, z - t.z); if (d < 1.75) cost[k] = 1e6; else if (d < 2.6) cost[k] += 1.5; } for (const f of zaeune) { const c = Math.cos(f.ry), s = Math.sin(f.ry), u = clamp((x - f.x) * c - (z - f.z) * s, -1, 1); if (Math.hypot(x - f.x - u * c, z - f.z + u * s) < .72) cost[k] += 9; } }
  dist.fill(1e9); const heap = [], push = (k, d) => { heap.push([d, k]); let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return t; };
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) if (Math.hypot(ce(i), ce(j)) < 1.2) { dist[i + j * G] = 0; push(i + j * G, 0); }
  while (heap.length) { const [d, k] = pop(); if (d > dist[k]) continue; const i = k % G, j = k / G | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= G || y >= G) continue; const q = x + y * G; if (cost[q] > 1e5 || (a && b && (cost[i + y * G] > 1e5 || cost[x + j * G] > 1e5))) continue; const n = d + Math.hypot(a, b) * (cost[k] + cost[q]) / 2; if (n < dist[q] - 1e-4) { dist[q] = n; push(q, n); } } }
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const k = i + j * G; let bx = 0, bz = 0, m = dist[k]; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const x = i + a, y = j + b; if ((!a && !b) || x < 0 || y < 0 || x >= G || y >= G) continue; if (a && b && (cost[i + y * G] > 1e5 || cost[x + j * G] > 1e5)) continue; const d = dist[x + y * G]; if (d < m) { m = d; bx = a; bz = b; } } const l = Math.hypot(bx, bz) || 1; dx[k] = bx / l; dz[k] = bz / l; }
}
export function richtung(x, z, out) { const u = clamp(x + off - .5, 0, G - 1.001), v = clamp(z + off - .5, 0, G - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j; let X = 0, Z = 0; for (const [p, q, w] of [[0, 0, (1 - a) * (1 - b)], [1, 0, a * (1 - b)], [0, 1, (1 - a) * b], [1, 1, a * b]]) { const k = i + p + (j + q) * G; X += dx[k] * w; Z += dz[k] * w; } const l = Math.hypot(X, Z); if (l < .05) { const r = Math.hypot(x, z) || 1; X = -x / r; Z = -z / r; } else { X /= l; Z /= l; } out.x = X; out.z = Z; return out; }
export const rest = (x, z) => { const i = clamp(Math.round(x + off - .5), 0, G - 1), j = clamp(Math.round(z + off - .5), 0, G - 1); return dist[i + j * G]; };
feld(0);
