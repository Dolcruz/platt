// Handschuhe und drei Werkzeuge: Hammer, Bratpfanne, Teigwalze. Der Kopf hängt an einer Feder hinterher, darum fühlt er sich nach Gewicht an.
import * as THREE from 'three';
import { N } from './netze.js';
import { stoff } from './stoff.js';
import { hoehe } from './gelaende.js';
import { clamp, strecke, V } from './hilfe.js';
const spiegel = g => { const o = g.clone(), p = o.attributes.position = o.attributes.position.clone(), n = o.attributes.normal = o.attributes.normal.clone(), I = Array.from(o.index.array); for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; o.setIndex(I); return o; };
// Handgelenk abknicken: der Unterarm steht nie senkrecht zum Griff, sondern fällt nach hinten unten ab
const knick = g => { const o = g.clone(), p = o.attributes.position = o.attributes.position.clone(), n = o.attributes.normal = o.attributes.normal.clone(), v = V(), X = V(1, 0, 0); for (let i = 0; i < p.count; i++) { const w = .8 * clamp((p.getZ(i) - .015) / .06); if (w > 0) { v.fromBufferAttribute(p, i); v.z -= .03; v.applyAxisAngle(X, w); v.z += .03; p.setXYZ(i, v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyAxisAngle(X, w); n.setXYZ(i, v.x, v.y, v.z); } } return o; };
export const SCHADEN = [0, 2.2, 3.6, 5.6];
// k: Abstand Hand zu Kopf, w: Federhärte, d: Dämpfung, r: Größe des Kopfs, b: halbe Breite quer
export const ZEUG = [{ id: 'hammer', name: 'Hammer', text: 'Von oben drauf: platt.', k: .62, w: [0, 34, 31, 28], d: 1.5, r: 0, b: 0 }, { id: 'pfanne', name: 'Bratpfanne', text: 'Schlägt alles weit weg und wirft Matsch zurück.', k: .6, w: [0, 42, 40, 38], d: 1.7, r: .1, b: 0 }, { id: 'walze', name: 'Teigwalze', text: 'Tief halten und losrennen.', k: 1.05, w: [0, 30, 29, 28], d: 1.9, r: .06, b: .3 }];
const SPITZE = { zeigen: [.003, .036, -.166], greifen: [.052, .062, -.085] }; // im Handschuh gemessen
const hm4 = new THREE.Matrix4(), hq = new THREE.Quaternion(), q = new THREE.Quaternion(), qx = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), up = V(0, 1, 0), d = V();
export class Haende {
  constructor(rig, scene) {
    this.rig = rig; const m = this.hm = stoff({ sc: 5, tiefe: .8 }); this.g = [0, 1].map(i => { const g = {}; for (const p of ['offen', 'greifen', 'faust', 'zeigen']) { const k = knick(N['hand_' + p]); g[p] = i ? spiegel(k) : k; } const o = new THREE.Mesh(g.offen, m); o.frustumCulled = false; rig.add(o); return { g, o }; });
    this.hammer = new THREE.Mesh(N.hammer1, stoff({ sc: 2.2, tiefe: .8 })); this.hammer.frustumCulled = false; this.hammer.layers.enable(1); scene.add(this.hammer); this.stufe = 1; this.wz = 0; this.links = false; this.quer = V(1, 0, 0); this.k = V(); this.kv = V(); this.alt = V(); this.tempo = 0; this.an = true; this.init = false; this.gr = 1; this.grZ = 1;
    const lg = new THREE.CylinderGeometry(.0022, .0022, 1, 5, 24, true).rotateX(-Math.PI / 2).translate(0, 0, -.5); this.faden = [0, 1].map(() => { const o = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: '#ffdf9a', toneMapped: false })), k = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshBasicMaterial({ color: '#d94a33', toneMapped: false })); o.frustumCulled = k.frustumCulled = false; rig.add(o); scene.add(k); return { o, k }; });
  }
  oben() { const a = stoff({ sc: 5, tiefe: .8 }), u = a.uniforms; a.uniforms = {}; const m = a.clone(); a.uniforms = m.uniforms = u; m.transparent = true; return m; } // gleiche Handschuhe, aber über dem Papier gemalt
  // Wer zeigt oder etwas zwischen den Fingern hat, dessen Handschuh liegt auf dem Strahl. Mit Hammer liegt er am Stiel an.
  richte(i, h, p = this.g[i].pose) { const f = p === 'zeigen' || p === 'greifen' ? 1 : 0; hq.copy(h.lq).multiply(qx); return f ? hq.premultiply(q.setFromUnitVectors(d.set(0, 0, -1).applyQuaternion(hq), h.ld)) : hq; }
  // Fingerspitze oder Zwickpunkt zwischen Daumen und Zeigefinger, in der Welt. Genau dort wird getippt und gegriffen.
  spitze(i, h, p = 'zeigen') { const [x, y, z] = (SPITZE[p] || SPITZE.zeigen); return V((i > 0) !== !!this.links ? -x : x, y, z).applyQuaternion(this.richte(i, h, p)).add(h.lp).applyMatrix4(this.rig.matrixWorld); }
  pose(i, p) { this.g[i].pose = p; const h = this.g[i], k = p + (this.links ? 1 : 0); if (h.p !== k) { h.p = k; h.o.geometry = this.g[this.links ? 1 - i : i].g[p]; } }
  zeige(i, h, dist, treffer, massstab) { // Zeigefaden mit Stecknadelkopf
    const f = this.faden[i]; f.o.visible = !!treffer && h.da; f.k.visible = !!treffer && h.da; if (!treffer) return; const L = dist / massstab, p = this.spitze(i, h).applyMatrix4(hm4.copy(this.rig.matrixWorld).invert()), z = V().copy(h.lo).addScaledVector(h.ld, L).sub(p), l = z.length(); f.o.position.copy(p); f.o.quaternion.setFromUnitVectors(V(0, 0, -1), z.divideScalar(l || 1)); f.o.scale.set(1, 1, Math.max(.01, l - .01)); if (z.dot(h.ld) < .2) f.o.visible = false; f.k.position.copy(h.o).addScaledVector(h.d, dist); f.k.scale.setScalar(clamp(L * .008, .006, .06) * massstab);
  }
  update(dt, st, an) {
    const H = st.h; H.forEach((h, i) => { const o = this.g[i].o; o.visible = h.da; o.position.copy(h.lp); o.quaternion.copy(this.richte(i, h)); }); const r = H[1]; this.hammer.visible = an && r.da; if (!an || !r.da) { this.init = false; this.tempo = 0; return; }
    this.gr += (this.grZ - this.gr) * (1 - Math.exp(-dt * 9)); const G = this.gr, Z = ZEUG[this.wz], soll = V(0, Z.k * G, 0).applyQuaternion(q.copy(r.q).multiply(qx)).add(r.p); if (!this.init) { this.k.copy(soll); this.kv.set(0, 0, 0); this.alt.copy(soll); this.init = true; } this.alt.copy(this.k); const W = Z.w[this.stufe] / (1 + (G - 1) * .22), n = 3, h = Math.min(dt, .05) / n; // gedämpfte Feder, schwerer Kopf eilt nach und schwingt etwas durch
    for (let i = 0; i < n; i++) { this.kv.addScaledVector(d.subVectors(soll, this.k).multiplyScalar(W * W).addScaledVector(this.kv, -Z.d * W), h); this.k.addScaledVector(this.kv, h); } if (this.k.distanceTo(soll) > .9 * G) { this.k.copy(soll); this.kv.set(0, 0, 0); this.alt.copy(soll); }
    const y = d.subVectors(this.k, r.p).normalize().clone(), z = V(0, 0, 1).applyQuaternion(q), x = V().crossVectors(y, z).normalize(); z.crossVectors(x, y); this.quer.copy(x); this.flach = (this.flach || V()).copy(z); this.hammer.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); this.hammer.position.copy(r.p); this.hammer.scale.setScalar(G); this.tempo = this.kv.length();
  }
  setStufe(n, gold = this.gold) { this.stufe = n; this.gold = gold; const k = ZEUG[this.wz].id; this.hammer.geometry = gold && k === 'hammer' ? this.vergoldet(n) : N[k + n]; }
  nimm(i) { this.wz = i; this.init = false; this.setStufe(this.stufe); this.hammer.material = stoff({ sc: i ? 1.4 : 2.2, tiefe: .8 }); }
  vergoldet(n) { return (this.au ??= {})[n] ??= (() => { const g = N['hammer' + n].clone(), p = g.attributes.position, c = g.attributes.color = g.attributes.color.clone(), a = g.attributes.aux = g.attributes.aux.clone(); for (let i = 0; i < p.count; i++) if (p.getY(i) > .4) { const l = .62 + .42 * c.getY(i); c.setXYZ(i, .92 * l, .64 * l, .13 * l); a.setY(i, .3); a.setZ(i, 7 * 16 / 255); } return g; })(); }
  trifft(m, r) { const Z = ZEUG[this.wz], R = r + Z.r * this.gr + (this.gr - 1) * .36; if (!Z.b) return strecke(m, this.alt, this.k) < R; const b = Z.b * this.gr; return strecke(m, V().copy(this.k).addScaledVector(this.quer, -b), V().copy(this.k).addScaledVector(this.quer, b)) < R; }
  get amBoden() { return this.k.y < hoehe(this.k.x, this.k.z) + .14 * this.gr; }
}
