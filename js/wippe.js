// Lineal auf Radiergummi: Wer aufs hohe Ende haut, schickt alles vom anderen Ende auf die Reise
import * as THREE from 'three';
import { N } from './netze.js';
import { stoff } from './stoff.js';
import { hoehe, WIPPEN } from './gelaende.js';
import { netz } from './welt.js';
import { clamp, V } from './hilfe.js';
const L = 2.3, HOCH = .5, RUHE = Math.asin(HOCH / L) * .93, POSE = [-1, 1.12, .86, 1.04, 1, 1, 1, .9, .45, -.3, -1.1, -.9, -1.04, -1];
export class Wippen {
  constructor(scene, spiel) { this.s = spiel; this.scene = scene; this.l = []; }
  neu() {
    for (const w of this.l) this.scene.remove(w.g); this.l = WIPPEN.map(p => {
      const g = new THREE.Group(), y = hoehe(p.x, p.z), gu = netz(N.radiergummi, stoff({ sc: 1.4 })), b = new THREE.Group(), li = netz(N.lineal, stoff({ sc: 1 })), kn = netz(N.knopf, stoff({ sc: 1 })); g.position.set(p.x, y, p.z); g.rotation.y = Math.atan2(-p.nz, p.nx); gu.rotation.y = Math.PI / 2; gu.scale.set(.75, .86, .7); b.position.y = HOCH; li.scale.set(L * 2 / 5.2, 1, 1.75); kn.position.set(L - .42, .09, 0); kn.scale.set(3.6, 2.4, 3.6); b.add(li, kn); g.add(gu, b); this.scene.add(g); const w = { ...p, y, g, b, i: 0, cd: 0 }; b.rotation.z = RUHE; return w;
    });
  }
  ende(w, o = V()) { return o.set(w.x + w.nx * (L - .42), w.y + HOCH + Math.sin(RUHE) * L, w.z + w.nz * (L - .42)); }
  frei(x, z, d) { return this.l.every(w => { const u = clamp((x - w.x) * w.nx + (z - w.z) * w.nz, -L, L); return Math.hypot(x - w.x - w.nx * u, z - w.z - w.nz * u) > d; }); }
  hammer(H, xr) { for (const w of this.l) if (!w.i && H.kv.y < -1.2 && H.trifft(this.ende(w), xr ? .45 : .8)) { this.los(w, clamp(H.tempo / 7, .75, 1.35)); H.kv.multiplyScalar(.15); return true; } return false; }
  landung(p, k = 1) { for (const w of this.l) if (!w.i && Math.hypot(p.x - w.x - w.nx * (L - .5), p.z - w.z - w.nz * (L - .5)) < .85) { this.los(w, k); return true; } return false; }
  los(w, k = 1) {
    const s = this.s, W = s.wesen, a = V(w.ax, w.y + .3, w.az), R = Math.hypot(w.ax, w.az) || 1; w.i = 1; w.b.rotation.z = -RUHE; s.gesehen.wippe = 1; s.ton.boing(a, .9); s.ton.schleuder(a); s.ton.stoss(this.ende(w)); s.puls(1, 110); let n = 0;
    for (const e of [...W.l]) { if (['platt', 'weg', 'flug', 'hand', 'haken', 'steigt', 'graebt'].includes(e.z) || e.A.luft) continue; const dx = e.p.x - w.x, dz = e.p.z - w.z, u = -(dx * w.nx + dz * w.nz), q = Math.abs(dx * w.nz - dz * w.nx), r = W.r(e); if (u < .5 - r || u > L + r + .35 || q > .75 + r) continue; n++; const f = (.7 + .5 * clamp(u / L)) * k, v = V(w.ax / R * 7.5 * f + (Math.random() - .5) * 2, 9.5 * f, w.az / R * 7.5 * f + (Math.random() - .5) * 2); e.weitP = e.p.clone(); W.fallen(e);
      if (e.A.boss || e.A.wurm) { W.treffer(e, 9 + s.nacht * 2, 'oben', null); W.stauch(e, V(0, 1, 0), 1); continue; } W.treffer(e, 2 + s.nacht * .6, 'wurf', v); if (e.z !== 'platt' && e.z !== 'weg') { e.z = 'flug'; e.t = 0; e.v.copy(v); e.wurf = true; e.traf = null; } }
    s.fx.spritzer(a, 10, s.KU.staub || [.5, .33, .18], 3, .06); if (n) { s.fx.wort(n > 2 ? 20 : 19, a.clone().setY(w.y + 2), 1.2 + n * .1); s.auf.moment('wippe', 7 + n * 3, a); s.ton.murren(a, 'kruemel', .8); }
  }
  update(dt, tick) { if (tick) for (const w of this.l) if (w.i) { w.b.rotation.z = -RUHE * POSE[w.i]; if (++w.i >= POSE.length) w.i = 0; } }
}
