// Handschuhe und der schwere Hammer. Der Kopf hängt an einer Feder hinterher, darum fühlt er sich nach Gewicht an.
import * as THREE from 'three';
import { N } from './netze.js';
import { stoff } from './stoff.js';
import { hoehe } from './gelaende.js';
import { clamp, strecke, V } from './hilfe.js';
const spiegel = g => { const o = g.clone(), p = o.attributes.position = o.attributes.position.clone(), n = o.attributes.normal = o.attributes.normal.clone(), I = Array.from(o.index.array); for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; o.setIndex(I); return o; };
// Handgelenk abknicken: der Unterarm steht nie senkrecht zum Griff, sondern fällt nach hinten unten ab
const knick = g => { const o = g.clone(), p = o.attributes.position = o.attributes.position.clone(), n = o.attributes.normal = o.attributes.normal.clone(), v = V(), X = V(1, 0, 0); for (let i = 0; i < p.count; i++) { const w = .8 * clamp((p.getZ(i) - .015) / .06); if (w > 0) { v.fromBufferAttribute(p, i); v.z -= .03; v.applyAxisAngle(X, w); v.z += .03; p.setXYZ(i, v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyAxisAngle(X, w); n.setXYZ(i, v.x, v.y, v.z); } } return o; };
export const SCHADEN = [0, 2.2, 3.6, 5.6], KOPF = .62;
const q = new THREE.Quaternion(), qx = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), up = V(0, 1, 0), d = V();
export class Haende {
  constructor(rig, scene) {
    this.rig = rig; const m = stoff({ sc: 5, tiefe: .8 }); this.g = [0, 1].map(i => { const g = {}; for (const p of ['offen', 'greifen', 'faust', 'zeigen']) { const k = knick(N['hand_' + p]); g[p] = i ? spiegel(k) : k; } const o = new THREE.Mesh(g.offen, m); o.frustumCulled = false; rig.add(o); return { g, o }; });
    this.hammer = new THREE.Mesh(N.hammer1, stoff({ sc: 2.2, tiefe: .8 })); this.hammer.frustumCulled = false; this.hammer.layers.enable(1); scene.add(this.hammer); this.stufe = 1; this.k = V(); this.kv = V(); this.alt = V(); this.tempo = 0; this.an = true; this.init = false; this.gr = 1; this.grZ = 1;
    const lg = new THREE.CylinderGeometry(.0022, .0022, 1, 5, 24, true).rotateX(-Math.PI / 2).translate(0, 0, -.5); this.faden = [0, 1].map(() => { const o = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: '#ffdf9a', toneMapped: false })), k = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshBasicMaterial({ color: '#d94a33', toneMapped: false })); o.frustumCulled = k.frustumCulled = false; rig.add(o); scene.add(k); return { o, k }; });
  }
  pose(i, p) { const h = this.g[i]; if (h.p !== p) { h.p = p; h.o.geometry = h.g[p]; } }
  zeige(i, h, dist, treffer, massstab) { // Zeigefaden mit Stecknadelkopf
    const f = this.faden[i]; f.o.visible = !!treffer && h.da; f.k.visible = !!treffer && h.da; if (!treffer) return; f.o.position.copy(h.lo).addScaledVector(h.ld, .05); f.o.quaternion.setFromUnitVectors(V(0, 0, -1), h.ld); const L = dist / massstab; f.o.scale.set(1, 1, Math.max(.01, L - .06)); f.k.position.copy(h.o).addScaledVector(h.d, dist); f.k.scale.setScalar(clamp(L * .008, .006, .06) * massstab);
  }
  update(dt, st, an) {
    const H = st.h; H.forEach((h, i) => { const o = this.g[i].o; o.visible = h.da; o.position.copy(h.lp); o.quaternion.copy(h.lq).multiply(qx); }); const r = H[1]; this.hammer.visible = an && r.da; if (!an || !r.da) { this.init = false; this.tempo = 0; return; }
    this.gr += (this.grZ - this.gr) * (1 - Math.exp(-dt * 9)); const G = this.gr, soll = V(0, KOPF * G, 0).applyQuaternion(q.copy(r.q).multiply(qx)).add(r.p); if (!this.init) { this.k.copy(soll); this.kv.set(0, 0, 0); this.alt.copy(soll); this.init = true; } this.alt.copy(this.k); const W = [0, 34, 31, 28][this.stufe] / (1 + (G - 1) * .22), n = 3, h = Math.min(dt, .05) / n; // gedämpfte Feder, schwerer Kopf eilt nach und schwingt etwas durch
    for (let i = 0; i < n; i++) { this.kv.addScaledVector(d.subVectors(soll, this.k).multiplyScalar(W * W).addScaledVector(this.kv, -1.5 * W), h); this.k.addScaledVector(this.kv, h); } if (this.k.distanceTo(soll) > .9 * G) { this.k.copy(soll); this.kv.set(0, 0, 0); this.alt.copy(soll); }
    const y = d.subVectors(this.k, r.p).normalize().clone(), z = V(0, 0, 1).applyQuaternion(q), x = V().crossVectors(y, z).normalize(); z.crossVectors(x, y); this.hammer.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); this.hammer.position.copy(r.p); this.hammer.scale.setScalar(G); this.tempo = this.kv.length();
  }
  setStufe(n, gold = this.gold) { this.stufe = n; this.gold = gold; this.hammer.geometry = N['hammer' + n]; if (gold) this.hammer.geometry = this.vergoldet(n); }
  vergoldet(n) { return (this.au ??= {})[n] ??= (() => { const g = N['hammer' + n].clone(), p = g.attributes.position, c = g.attributes.color = g.attributes.color.clone(), a = g.attributes.aux = g.attributes.aux.clone(); for (let i = 0; i < p.count; i++) if (p.getY(i) > .4) { const l = .75 + .35 * c.getY(i); c.setXYZ(i, Math.min(1, .98 * l), Math.min(1, .78 * l), .32 * l); a.setY(i, .28); a.setZ(i, 7 * 16 / 255); } return g; })(); }
  trifft(m, r) { return strecke(m, this.alt, this.k) < r + (this.gr - 1) * .36; }
  get amBoden() { return this.k.y < hoehe(this.k.x, this.k.z) + .14 * this.gr; }
}
