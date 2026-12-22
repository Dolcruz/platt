// Bastelteile: Zweige, Leisten, Garn, Steine, Knöpfe. Jedes Teil trägt Farbe, uv und aux (Schatten, Rauheit, Stoff, Extra).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, hex, mix, noise } from './kneten.js';
export const STOFF = { knete: 0, holz: 1, garn: 2, leinen: 3, filz: 4, auge: 5, glut: 6, metall: 7, pappe: 8 };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const bent = (a, b, s, k = .04) => { const m = a.clone().lerp(b, .35), n = a.clone().lerp(b, .7), L = a.distanceTo(b) * k; m.x += noise(s, 1, 1) * L; m.z += noise(s, 2, 1) * L; n.x += noise(s, 3, 1) * L; n.z += noise(s, 4, 1) * L; return new THREE.CatmullRomCurve3([a, m, n, b]); };
// Fehlende Attribute ergänzen, damit sich alles zu einem Netz verschmelzen lässt
export function teil(g, stoff, col, rough = .7, extra = 0) {
  const n = g.attributes.position.count; if (!g.index) g.setIndex([...Array(n).keys()]); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (col) { const C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
  const A = new Float32Array(n * 4); for (let i = 0; i < n; i++) A.set([1, rough, STOFF[stoff], extra], i * 4); g.setAttribute('aux', new THREE.BufferAttribute(A, 4));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'aux'].includes(k)) g.deleteAttribute(k); return g;
}
export const merge = l => mergeGeometries(l.flat(9));
export const put = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const S = Array.isArray(s) ? V(...s) : V(s, s, s); g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), S)); return g; };

export function twig(curve, r0, r1, seed, seg = 14, rad = 8, knots = .22, tint = [1, .86, .72]) { // Zweig: ungleich dick, mit Knoten und geschlossenen Enden
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false), P = g.attributes.position, uv = g.attributes.uv, n = P.count, C = new Float32Array(n * 3), c = V(0, 0, 0), L = curve.getLength();
  for (let i = 0; i < n; i++) { const t = Math.floor(i / (rad + 1)) / seg; curve.getPointAt(clamp(t), c); const j = i % (rad + 1) % rad, R = mix(r0, r1, t) * (1 + knots * noise(t * L * 5 + seed, j * .9, seed * 1.7) + knots * .8 * noise(t * L * 14, seed, 2)); P.setXYZ(i, c.x + (P.getX(i) - c.x) * R, c.y + (P.getY(i) - c.y) * R, c.z + (P.getZ(i) - c.z) * R); const v = .62 + .2 * noise(t * 6 + seed, j, 1); C.set(tint.map(q => q * v), i * 3); uv.setXY(i, uv.getY(i) + seed * .13, t * L * .5); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); const out = [teil(g, 'holz', null, .82)];
  for (const e of [0, 1]) { const o = curve.getPointAt(e), d = curve.getTangentAt(e).multiplyScalar(e ? 1 : -1), k = new THREE.CircleGeometry((e ? r1 : r0) * 1.02, rad); k.applyMatrix4(new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d), V(1, 1, 1))); out.push(teil(k, 'holz', tint.map(q => q * .95), .85)); }
  return merge(out);
}
export function plank(w, h, d, seed, tint = 1, r = .018, col = [1, .93, .84]) { // Leiste mit gebrochenen Kanten, Maserung längs
  const ax = w >= h && w >= d ? 0 : h >= d ? 1 : 2, sg = [w, h, d].map((v, i) => i === ax ? Math.max(3, Math.ceil(v / .22)) : 4), g = new THREE.BoxGeometry(w, h, d, ...sg), P = g.attributes.position, uv = g.attributes.uv, N = g.attributes.normal, C = new Float32Array(P.count * 3), hf = [w / 2, h / 2, d / 2], q = [0, 0, 0], v = tint * (.82 + .2 * noise(seed * 3.3, 1, 1)); r = Math.min(r, ...hf.map(x => x * .8));
  for (let i = 0; i < P.count; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)]; for (let k = 0; k < 3; k++) { if (k !== ax) { const t = p[k] / hf[k]; p[k] = Math.abs(t) > .4 && Math.abs(t) < .6 ? Math.sign(t) * (hf[k] - r) : p[k]; } q[k] = clamp(p[k], -hf[k] + r, hf[k] - r); }
    const e = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], l = Math.hypot(...e) || 1, a = p[ax], wob = .5 * r; const o = p.map((_, k) => q[k] + e[k] / l * r + (k === ax ? 0 : noise(a * 2.2 + seed * 9, k * 3, seed) * wob + noise(p[0] * 9 + seed, p[1] * 9, p[2] * 9) * r * .3)); P.setXYZ(i, ...o);
    const n = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))], s = n[ax] > .5 ? null : [0, 1, 2].find(k => k !== ax && n[k] < .5); s === null ? uv.setXY(i, p[(ax + 1) % 3] * 1.4 + seed * .37, p[(ax + 2) % 3] * .3) : uv.setXY(i, p[s] * 1.4 + seed * .37, a * .42 + seed * .61); const edge = l > r * .9 ? 1.1 : 1; C.set(col.map(c => c * v * edge), i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return teil(g, 'holz', null, .82);
}
const yarnUv = (g, L, r) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i) * L * .12 / r); return g; };
export const rope = (pts, r, c = [.86, .72, .5], seg = 4, rad = 6) => { const k = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(k, Math.max(3, Math.round(pts.length * seg)), r, rad); return teil(yarnUv(g, k.getLength(), r), 'garn', c, .95); };
export const lash = (p, dir, R, seed, turns = 4, col = [.9, .77, .55]) => { // Garnwicklung um einen Knoten
  const pts = [], d = dir.clone().normalize(), a = V(0, 1, 0).cross(d).normalize(); if (a.lengthSq() < .1) a.set(1, 0, 0); const b = d.clone().cross(a); for (let i = 0; i <= turns * 7; i++) { const t = i / 7 * 6.283, h = (i / (turns * 7) - .5) * R * 1.4 + noise(i * .3, seed, 1) * .012, q = R * (1 + .06 * noise(i, seed, 2)); pts.push(p.clone().addScaledVector(a, Math.cos(t) * q).addScaledVector(b, Math.sin(t) * q).addScaledVector(d, h)); }
  pts.push(pts.at(-1).clone().add(V(.05, -.08, .05)), pts.at(-1).clone().add(V(.06, -.2, .07))); const k = new THREE.CatmullRomCurve3(pts), w = Math.min(.021, R * .2), g = new THREE.TubeGeometry(k, Math.round(pts.length * 1.5), w, 5); return teil(yarnUv(g, k.getLength(), w), 'garn', col, .95); };
export function stone(s, i, r, det = 3) { const g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position, n = P.count, v = .2 + r() * .2, C = new Float32Array(n * 3), a = 1 + r() * .5, b = .6 + r() * .25; const ao = []; for (let k = 0; k < n; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k), q = s * (1 + .28 * noise(x * 1.4 + i * 7, y * 1.4, z * 1.4)); P.setXYZ(k, x * q * a, y * q * b, z * q); g.attributes.normal.setXYZ(k, x / a, y / b, z); C.set([v, v * .96, v * .9], k * 3); ao.push(clamp(.75 + y * .5, .3, 1)); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.normalizeNormals(); teil(g, 'knete', null, .75); ao.forEach((v, k) => g.attributes.aux.setX(k, v)); return g.rotateY(r() * 6); }
// Auge: uv ist der Abstand zur Blickachse in zwei Richtungen, Rot der Anteil entlang der Achse. Beides wächst gerade mit dem Ort, darum rechnet der Stoff die Pupille pro Pixel und sie bleibt auf jedem noch so groben Netz rund
export function eye(r, seed = 0, gaze = [0, 0, 1], stoff = 'auge') { const g = new THREE.SphereGeometry(r, 14, 10), P = g.attributes.position, U = g.attributes.uv, d = V(...gaze).normalize(), a = V(0, 1, .01).cross(d).normalize(), b = V(...d).cross(a), p = V(0, 0, 0); teil(g, stoff, [1, 1, 1], .15); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).divideScalar(r); U.setXY(i, p.dot(a), p.dot(b)); g.attributes.color.setX(i, .5 + .5 * p.dot(d)); } return g; }
export function button(r, col, holes = 4) { // Knopf mit Rand und Löchern
  const pts = [[0, .16], [.62, .16], [.72, .3], [.9, .32], [1, .16], [.98, -.1], [.8, -.18], [0, -.18]].map(([x, y]) => new THREE.Vector2(x * r, y * r)), g = teil(new THREE.LatheGeometry(pts, 20), 'metall', col, .3), out = [g]; g.computeVertexNormals();
  for (let i = 0; i < holes; i++) { const a = i / holes * 6.283 + .78; out.push(teil(new THREE.CylinderGeometry(r * .11, r * .11, .02 * r, 8).translate(Math.cos(a) * r * .28, r * .165, Math.sin(a) * r * .28), 'filz', [.03, .02, .02], .9)); } return merge(out);
}
export const lathe = (pts, stoff, col, rough, seg = 24) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg); return teil(g, stoff, col, rough); };
export const glow = (r, col = [1, .62, .2], sy = 1) => teil(new THREE.SphereGeometry(r, 9, 7).scale(1, sy, 1), 'glut', col, .5);
export const wiggle = (g, a, f, s = 0) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, x + a * noise(x * f + s, y * f, z * f), y + a * noise(x * f, y * f + s + 9, z * f), z + a * noise(x * f, y * f, z * f + s + 5)); } g.computeVertexNormals(); return g; };
export { THREE, clamp, hex, mix, noise };
