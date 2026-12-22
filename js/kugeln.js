// Garnknäuel, Schneeball, Kastanie: dicke Kugeln, die man mit dem Hammer durch die Reihen drischt
import * as THREE from 'three';
import { N } from './netze.js';
import { FELD, stoff } from './stoff.js';
import { aufEis, BAEUME, hoehe, imGraben, K, PLAETZE } from './gelaende.js';
import { clamp, V, winkel } from './hilfe.js';
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = V(), s = V();
export class Kugeln {
  constructor(scene, spiel) { this.scene = scene; this.s = spiel; this.l = []; this.rad = 1; }
  neu() { if (this.I) { this.scene.remove(this.I); this.I.dispose(); } this.I = new THREE.InstancedMesh(N[K.kugel], stoff({ sc: 1.2 }), 4); this.I.frustumCulled = false; this.I.layers.enable(1); this.scene.add(this.I); this.auf(); }
  auf() { this.l = PLAETZE.map((p, i) => this.stell({ i })); } // frische Kugeln an ihre Plätze
  stell(k) { const p = PLAETZE[k.i]; k.r = (K.id === 'winter' ? .52 : .58) * this.rad; k.p = V(p.x, hoehe(p.x, p.z) + k.r, p.z); k.v = V(); k.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(k.i * 2, k.i, 0)); k.weg = 0; k.pop = 0; k.hat = new Map(); return k; }
  stoss(k, v) { k.v.add(v); if (k.v.length() > 17) k.v.setLength(17); }
  wind(p, yaw, w, halb, kraft) { for (const k of this.l) { const x = k.p.x - p.x, z = k.p.z - p.z, d = Math.hypot(x, z); if (k.weg || d > w || Math.abs(winkel(Math.atan2(x, z) - yaw)) > halb) continue; this.stoss(k, V(x / d * kraft * .7, 0, z / d * kraft * .7)); } }
  boom(p, r, kraft = 1) { for (const k of this.l) { const d = k.p.distanceTo(p); if (!k.weg && d < r + k.r) this.stoss(k, V(k.p.x - p.x, 0, k.p.z - p.z).normalize().multiplyScalar(7 * kraft).setY(2.5 * kraft)); } }
  update(dt) {
    const S = this.s, W = S.wesen; for (const k of this.l) {
      if (k.weg) { k.weg -= dt; if (k.weg <= 0) this.stell(k); continue; } k.pop = Math.min(1, k.pop + dt * 3); const v = k.v, h = hoehe(k.p.x, k.p.z), R = Math.hypot(k.p.x, k.p.z), luft = k.p.y > h + k.r + .06, sp = Math.hypot(v.x, v.z); v.y -= 12 * dt;
      if (!luft && R < FELD) { const e = .25, gx = hoehe(k.p.x + e, k.p.z) - hoehe(k.p.x - e, k.p.z), gz = hoehe(k.p.x, k.p.z + e) - hoehe(k.p.x, k.p.z - e); if (sp > .5) { v.x -= gx * 9 * dt; v.z -= gz * 9 * dt; } const f = Math.exp(-dt * (aufEis(k.p.x, k.p.z) ? .08 : sp < 1 ? 1.8 : .42)); v.x *= f; v.z *= f; if (sp < .12) v.x = v.z = 0; if (K.id === 'winter' && sp > 1) k.r = Math.min(1.05 * this.rad, k.r + sp * dt * .014); }
      const ax0 = k.p.x, az0 = k.p.z; k.p.addScaledVector(v, dt); const h2 = hoehe(k.p.x, k.p.z); if (Math.hypot(k.p.x, k.p.z) < FELD && k.p.y < h2 + k.r) { if (imGraben(k.p.x, k.p.z, -.3) && k.p.y < .1) { S.ton.plumps(k.p); S.fx.spritzer(V(k.p.x, -.2, k.p.z), 20, [[.3, .75, .8], [.6, .9, .95]], 4, .07, 1.4); k.weg = 9; continue; } k.p.y = h2 + k.r; if (v.y < -3.5) { S.ton.stoss(k.p, .5); v.y *= -.35; } else v.y = Math.max(0, v.y); }
      if (k.p.y < -8) { k.weg = 9; continue; } const dx = k.p.x - ax0, dz = k.p.z - az0, l = Math.hypot(dx, dz); if (l > 1e-4) k.q.premultiply(q.setFromAxisAngle(ax.set(dz / l, 0, -dx / l), l / k.r));
      const prall = (x, z, r, holz) => { const a = k.p.x - x, b = k.p.z - z, d = Math.hypot(a, b), g = r + k.r; if (d >= g || d < 1e-4) return; const n = a / d, o = b / d, c = v.x * n + v.z * o; k.p.x = x + n * g; k.p.z = z + o * g; if (c < 0) { v.x -= 1.6 * c * n; v.z -= 1.6 * c * o; if (c < -2) S.ton[holz ? 'stoss' : 'hau'](k.p, .6); } }; for (const t of S.tuerme) prall(t.x, t.z, 1.35, 1); for (const b of BAEUME) prall(b.x, b.z, .42 * b.s, 1); prall(0, 0, .95, 1);
      if (sp > 3) for (const f of S.bauten.z) if (Math.hypot(f.x - k.p.x, f.z - k.p.z) < k.r + .4) { S.kauen(f, 9); v.multiplyScalar(.75); break; }
      if (S.modus === 'boden' && !S.ko) { const a = k.p.x - S.kopf.x, b = k.p.z - S.kopf.z, d = Math.hypot(a, b); if (d < k.r + .3 && sp < 3 && d > .01) { const c = (k.r + .3 - d) * 9; v.x += a / d * c * dt * 14; v.z += b / d * c * dt * 14; } }
      if (sp > 1.9) for (const e of W.l) { if (['platt', 'weg', 'hand', 'haken', 'graebt'].includes(e.z) || (k.hat.get(e) || 0) > S.t || (e.z === 'steigt' && e.t < .8)) continue; const c = W.mitte(e, ax); if (Math.hypot(c.x - k.p.x, c.z - k.p.z) > k.r + W.r(e) * .85 || Math.abs(c.y - k.p.y) > k.r + W.h(e) * .55) continue; k.hat.set(e, S.t + .5); const g = e.A.masse * e.gr > 2.5; W.treffer(e, clamp(sp * .62, 1.4, 9) * this.rad * (k.r / .55), 'wurf', V(v.x, 0, v.z).multiplyScalar(.85).setY(3)); S.ton.hau(k.p, sp / 12); k.n = (k.n || 0) + 1; if (g) { v.x *= -.35; v.z *= -.35; } else v.multiplyScalar(.93); if (S.modus !== 'vogel') S.puls(.4, 40); }
      if (sp > 1 && !luft && (k.rt = (k.rt || 0) - dt) < 0) { k.rt = clamp(1.2 / sp, .08, .4); S.ton.rollen(k.p, clamp(sp / 12)); }
    }
    this.bild();
  }
  bild() { let n = 0; for (const k of this.l) if (!k.weg) { m.compose(k.p, k.q, s.setScalar(k.r * [.5, 1.15, .95, 1][Math.min(3, k.pop * 4 | 0)])); this.I.setMatrixAt(n++, m); } this.I.count = n; this.I.visible = n > 0; this.I.instanceMatrix.needsUpdate = true;
  }
}
