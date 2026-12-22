import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const H = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 2147483648 - 1; };
export function noise(x, y = 0, z = 0) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z), L = mix; return L(L(L(H(X, Y, Z), H(X + 1, Y, Z), u), L(H(X, Y + 1, Z), H(X + 1, Y + 1, Z), u), v), L(L(H(X, Y, Z + 1), H(X + 1, Y, Z + 1), u), L(H(X, Y + 1, Z + 1), H(X + 1, Y + 1, Z + 1), u), v), w); }
export const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const winkel = a => Math.atan2(Math.sin(a), Math.cos(a));
// Abstand Punkt p zur Strecke a..b
const ab = V(), ap = V(); export const strecke = (p, a, b) => { ab.subVectors(b, a); ap.subVectors(p, a); const t = clamp(ap.dot(ab) / (ab.lengthSq() || 1)); return ap.addScaledVector(ab, -t).length(); };
