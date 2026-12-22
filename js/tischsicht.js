// Vogelblick mit den Händen: Tisch packen, drehen, größer ziehen, Monster herauspicken und werfen, mit dem Finger platt tippen.
// In Mixed Reality steht das Set als Diorama im echten Zimmer. Beim Hineinspringen wächst die Kulisse rundherum zu.
import * as THREE from 'three';
import { FELD } from './stoff.js';
import { clamp, V } from './hilfe.js';
export const MASS = 20, BRETT = -2.35; // Verkleinerung im Vogelblick, Unterkante des Holzbretts
const UP = V(0, 1, 0), ab = V(), PICK = new Set(['lauf', 'pustet', 'kaut', 'taumel', 'rutsch', 'klaut', 'oben', 'haut', 'spuckt', 'trommelt']), TOT = { platt: 1, weg: 1, hand: 1, haken: 1, graebt: 1, steigt: 1, flug: 1 };
export const TISCH = {
  mass() { return this.modus === 'vogel' && !this.fahrt ? this.massstab : this.ar ? this.ar.s : MASS; },
  // Mixed Reality: T ist der Fuß des Bretts im echten Raum, q dreht das Set zum Spieler, s ist die Verkleinerung
  arAn() {
    const { lk, lb } = this.eing, f = V(lb.x, 0, lb.z); if (f.lengthSq() < .05) f.set(0, 0, -1); f.normalize(); const s = clamp(this.arS || 38, 20, 90); this.ar = { s, T: V(lk.x + f.x * (.22 + 25 / s), clamp(lk.y - .78, .38, 1.05), lk.z + f.z * (.22 + 25 / s)), q: new THREE.Quaternion().setFromAxisAngle(UP, -Math.atan2(-f.x, -f.z)) };
    if (this.drin) this.raus(); this.fahrt = null; this.modus = 'vogel'; this.arRig(); this.raum = 1; this.welt.raum(1);
  },
  arBoden() { return this.ar && this.modus === 'vogel' && !this.fahrt ? BRETT - (this.ar.T.y - (this.sitzHoch || 0)) * this.ar.s : 0; }, // wo der echte Fußboden in Knetmaßen liegt
  arAus() { if (!this.ar) return; this.ar = null; this.tg = null; this.raum = 0; this.welt.raum(0); if (this.modus === 'vogel' && !this.fahrt) { this.rig.quaternion.identity(); this.stelle(this.letzter.x, this.letzter.z); } },
  arRig() { const { s, T, q } = this.ar, R = this.rig; R.scale.setScalar(s); R.quaternion.copy(q); R.position.copy(T).multiplyScalar(-s).applyQuaternion(q); R.position.y += BRETT; R.updateMatrixWorld(true); this.massstab = s; },
  arUmbau(u, dt) { // Kulissenwechsel im echten Zimmer: das alte Set schrumpft in den Tisch, das neue ploppt hoch
    const S = this.ar.s, bild = k => { this.modus = 'vogel'; this.ar.s = S / k; this.arRig(); this.ar.s = S; this.massstab = S; }; this.tab.visible = false; for (const m of [...this.mz, this.eti, this.anz, this.ban]) m.m.visible = false; this.hd.update(Math.max(1e-4, dt), this.eing, false); this.hd.faden.forEach(f => f.o.visible = f.k.visible = false);
    if (u.p === 0) { const k = clamp(u.t / .55); bild(Math.max(.002, 1 - k * k * k)); this.rig.quaternion.copy(this.ar.q); if (k >= 1) { u.p = 1; u.g = this.bauUm(u.i); } } else if (u.p === 1) { const f = u.g.next().done; bild(.002); if (f) { u.p = 2; u.t = 0; this.ton.sog(1.3); } }
    else { const k = clamp(u.t / .7), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; bild(Math.max(.002, e)); if (k >= 1) { this.umbau = null; this.ton.popp(V(0, 1, 0)); this.sage(this.KU.name, this.KU.unter, '#b9862c'); this.ton.melodie([65, 72, 77, 81], 'kal', .1); } }
  },
  arKopf() { const { s, T, q } = this.ar; return V().subVectors(this.eing.lk, T).multiplyScalar(s).applyQuaternion(q).add(V(0, BRETT, 0)); },
  arLesen() { const R = this.rig, a = this.ar; a.s = this.arS = R.scale.x; a.q.copy(R.quaternion); a.T.set(0, BRETT, 0).sub(R.position).divideScalar(a.s).applyQuaternion(R.quaternion.clone().invert()); this.massstab = a.s; },
  zumVogel() { if (!this.ar) { this.fahre('vogel', this.vogelPunkt(), MASS); return; } this.fahre('vogel', null, this.ar.s); if (this.fahrt) { this.fahrt.q0 = this.rig.quaternion.clone(); this.fahrt.ar = true; } },
  raumBild(dt) { // wie viel echtes Zimmer zu sehen ist
    if (!this.ar) { if (this.raum) { this.raum = 0; this.welt.raum(0); } return; } const f = this.fahrt, k = f ? clamp(f.t) : 0, soll = this.umbau || this.kino.an ? 0 : f ? (f.modus === 'vogel' ? clamp(k * 1.5 - .5) : this.modus === 'vogel' ? clamp(1 - k * 1.45) : 0) : this.modus === 'vogel' ? 1 : 0; this.raum = f ? soll : this.raum + (soll - this.raum) * (1 - Math.exp(-dt * 9)); if (Math.abs(this.raum - soll) < .01) this.raum = soll; this.welt.raum(this.raum);
  },
  // Den Tisch anfassen: eine Hand zieht, zwei Hände drehen und vergrößern
  tischGriff(L, R) {
    const g = this.tg, rig = this.rig, zt = this.zeig[1]?.art === 'turm', lo = L.G && !this.pick?.[0], ro = R.G && !this.pick?.[1]; const neu = !g && L.Gd && lo && !(zt && this.zeig[1].t.stufe === 3); if (!g && !neu) return false; if (!lo) { this.tg = null; if (this.ar) this.arLesen(); return false; }
    const zwei = ro && L.da && R.da, S = this.ar ? [18, 90] : [11, 42]; if (neu || g.zwei !== zwei) { this.tg = zwei ? { zwei, W: V().addVectors(L.p, R.p).multiplyScalar(.5), d: Math.max(.06, L.lp.distanceTo(R.lp)), s: rig.scale.x, a: Math.atan2(R.lp.x - L.lp.x, R.lp.z - L.lp.z), q: rig.quaternion.clone() } : { zwei, W: L.p.clone() }; this.puls(.35, 30, 0); if (neu) this.ton.tipp(.8); this.gesehen.tisch = 1; return true; }
    if (zwei) { const s = clamp(g.s * g.d / Math.max(.06, L.lp.distanceTo(R.lp)), ...S), a = Math.atan2(R.lp.x - L.lp.x, R.lp.z - L.lp.z); rig.quaternion.setFromAxisAngle(UP, g.a - a).multiply(g.q); rig.scale.setScalar(s); ab.addVectors(L.lp, R.lp).multiplyScalar(.5 * s).applyQuaternion(rig.quaternion); rig.position.copy(g.W).sub(ab); this.massstab = s; }
    else { ab.copy(L.lp).multiplyScalar(rig.scale.x).applyQuaternion(rig.quaternion).add(rig.position); rig.position.add(g.W).sub(ab); }
    if (!this.ar) { const K = V().copy(this.eing.lk).multiplyScalar(rig.scale.x).applyQuaternion(rig.quaternion).add(rig.position), r = Math.hypot(K.x, K.z), y = clamp(K.y, 5, 34); rig.position.y += y - K.y; if (r > 40) { rig.position.x -= K.x * (1 - 40 / r); rig.position.z -= K.z * (1 - 40 / r); } } else this.arLesen(); rig.updateMatrixWorld(true); return true;
  },
  // Monster zwischen Daumen und Zeigefinger, oder einfach mit dem Finger drauf
  vogelHand(dt, L, R) {
    if (!this.eing.xr) return; const M = this.massstab, W = this.wesen; this.pick ??= [null, null]; this.tippT ??= [0, 0]; this.pickT = Math.max(0, (this.pickT || 0) - dt);
    [L, R].forEach((h, i) => {
      if (!h.da) return; const e = this.pick[i], tip = this.hd.spitze(i, h, e || h.G ? 'greifen' : 'zeigen'), v = h.v.length() / M; this.tippT[i] -= dt;
      if (e) { if (e.z !== 'hand') { this.pick[i] = null; return; } if (h.G) { this.gesehen.pick = 1; e.p.copy(tip); e.p.y -= e.A.h * e.gr * .5; e.ry += dt * 2; e.druck = .3; if (Math.random() < dt * 5) h.puls(.25, 20); return; } this.pick[i] = null; e.z = 'flug'; e.t = 0; e.traf = null; e.v.copy(h.v); const l = e.v.length(), max = 4 * M; if (l > max) e.v.multiplyScalar(max / l); e.schwer = 5.5 * M; /* fällt wie ein echtes Ding im Zimmer */ e.wurf = l > .3 * M; e.scharf = e.A.knall && e.wurf; e.gr = e.gr0 || e.gr; e.weitP = null; e.fall = e.wurf ? 0 : 3; if (e.wurf) { this.ton.zisch(h.p, .4); this.ton.murren(e.p, 'kruemel', 1.2); } this.pickT = .5; return; }
      if (h.Gd && !this.tg && this.pickT <= 0) { let b = null, m = .042 * M; const spitz = this.hd.spitze(i, h); for (const o of W.l) if (o.A.masse <= 1.2 && PICK.has(o.z) && !o.tot) { const c = W.mitte(o), q = Math.min(c.distanceTo(tip), c.distanceTo(spitz)) - W.r(o); if (q < m) { m = q; b = o; } } if (b) { W.fallen(b); b.z = 'hand'; b.t = 0; b.gr0 = b.gr; b.gr *= 1.6; this.pick[i] = b; h.Gd = false; this.ton.murren(b.p, 'kruemel', .8); this.ton.popp(b.p); h.puls(.8, 60); this.gesehen.pick = 1; return; } }
      if (-h.v.y / M < .28 || h.v.y > -.6 * v * M || this.tippT[i] > 0 || this.tg || h.G || h.T) return; const nah = (p, r) => p.distanceTo(tip) < r + .009 * M;
      for (const o of W.l) if (!TOT[o.z] && (o.hcd || 0) < this.t) { const m = W.mitte(o); if (!nah(m, Math.max(W.r(o), W.h(o) * .4))) continue; o.hcd = this.t + .35; this.tippT[i] = .22; W.delle(o, tip, 1.1); W.treffer(o, 1.2 + this.nacht * .5 + this.hd.stufe * .6, 'oben', null); this.ton.hau(m, .35); h.puls(1, 55); if (o.hp <= 0) this.fx.wort(this.t % 2 < 1 ? 0 : 12, m.setY(m.y + 1.2), 1.6); this.gesehen.finger = 1; return; }
      if (this.zustand === 'nacht') { if (v > .3 && this.helfer.getroffen(null, null, { trifft: (m, r) => nah(m, r), kv: h.v.clone().multiplyScalar(.2) })) this.tippT[i] = .8; return; }
      if (v > .22 && this.karten.offen) for (const c of this.karten.l) if (c.g.visible && !c.aus && c.k >= 1 && nah(V().copy(c.g.position).setY(c.g.position.y + 1.3), .55)) { this.karten.nimm(c.i); this.tippT[i] = .8; h.puls(1, 60); return; }
      if (v > .22 && this.kGr > .9 && this.ruh >= 0 && !this.karten.offen && !this.wartend && nah(this.klappe.localToWorld(V(0, 1.5, 0)), .75)) { this.tippT[i] = 1; h.puls(1, 80); this.starten(); return; }
      if (v > .3 && this.helfer.getroffen(null, null, { trifft: (m, r) => nah(m, r), kv: h.v.clone().multiplyScalar(.2) })) this.tippT[i] = .8;
    });
  }
};
