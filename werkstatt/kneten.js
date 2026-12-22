// Kneten: Formen als Distanzfunktionen, daraus ein Netz (Surface Nets). So verschmelzen Arm und Bauch wie echte Knete.
import * as THREE from 'three';
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const H = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 2147483648 - 1; };
export function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z), L = (a, b, t) => a + (b - a) * t; return L(L(L(H(X, Y, Z), H(X + 1, Y, Z), u), L(H(X, Y + 1, Z), H(X + 1, Y + 1, Z), u), v), L(L(H(X, Y, Z + 1), H(X + 1, Y, Z + 1), u), L(H(X, Y + 1, Z + 1), H(X + 1, Y + 1, Z + 1), u), v), w); }
export const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
export const ell = (x, y, z, rx, ry, rz) => { const a = x / rx, b = y / ry, c = z / rz, k = Math.sqrt(a * a + b * b + c * c), g = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2); return g < 1e-6 ? -Math.min(rx, ry, rz) : k * (k - 1) / g; };
export const cap = (x, y, z, a, b, r, s = r) => { const px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return Math.sqrt((px - bx * h) ** 2 + (py - by * h) ** 2 + (pz - bz * h) ** 2) - mix(r, s, h); };

export function knead(f, lo, hi, cell, color, opt = {}) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / cell) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), B = 4, R = B * cell * .5 * 1.7321 * 1.25;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { // grob vortasten, nur nahe der Oberfläche genau rechnen
    const c = B / 2 * cell, d = f(lo[0] + i * cell + c, lo[1] + j * cell + c, lo[2] + k * cell + c), far = Math.abs(d) > R;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) F[at(a, b, c)] = far ? d : f(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
  }
  const P = [], id = new Int32Array(nx * ny * nz).fill(-1), E = []; for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) if (!(a >> b & 1)) E.push([a, a | 1 << b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = [0, 0, 0, 0, 0, 0, 0, 0]; let m = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))]; if (v[c] < 0) m |= 1 << c; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0; for (const [a, b] of E) if ((m >> a & 1) !== (m >> b & 1)) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; q++; }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / q) * cell, lo[1] + (j + y / q) * cell, lo[2] + (k + z / q) * cell);
  }
  const I = [], quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = F[at(i, j, k)] < 0; 
    if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
  const V = P.length / 3, N = new Float32Array(V * 3), C = new Float32Array(V * 3), A = new Float32Array(V * 4), e = cell * .55, K = opt.ao ?? 1;
  for (let i = 0; i < V; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; N.set([a, b, c], i * 3);
    let o = 0, w = 1; for (let s = 1; s < 5; s++) { const h = s * .055 * K; o += w * Math.max(0, h - f(x + a * h, y + b * h, z + c * h)); w *= .75; } const col = color(x, y, z); C.set(col.slice(0, 3), i * 3); A[i * 4] = clamp(1 - o * 3.4 / K, .12, 1); A[i * 4 + 1] = col[3] ?? .55; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aux', new THREE.BufferAttribute(A, 4)); g.setIndex(I); return g;
}
export const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// zwei nicht ganz verknetete Farben
export const marble = (A, B, x, y, z, s = 3) => { const w = noise(x * 2.1 + 5, y * 2.1, z * 2.1) * 1.6, t = sst(.25, .75, .5 + .5 * Math.sin((y * s + w * 2.2 + x * 1.3) * 3.1)) * .75 + noise(x * 9, y * 9, z * 9) * .08; return A.map((a, i) => mix(a, B[i], clamp(t))); };
