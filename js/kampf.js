// Nahkampf: Hammer, Bratpfanne, Teigwalze, Batzen formen, Kleine packen und werfen. Wird in Spiel eingemischt.
import { BAEUME, hoehe, imGraben, K as KU } from './gelaende.js';
import { SCHADEN, ZEUG } from './haende.js';
import { clamp, V } from './hilfe.js';
import { FELD } from './stoff.js';
const WEG = { platt: 1, weg: 1, hand: 1, graebt: 1 }, AMBODEN = new Set(['lauf', 'pustet', 'haut', 'graebt', 'spuckt', 'kaut', 'taumel', 'trommelt', 'klaut']), PACKBAR = new Set(['lauf', 'pustet', 'kaut', 'flug', 'taumel', 'rutsch', 'klaut', 'oben']);
const RUFE = { hammer: [0, 1, 2], pfanne: [13, 14, 2], walze: [15, 0, 1] };
export const KAMPF = {
  nimmZeug(i, still) { // Werkzeug wechseln
    const frei = ZEUG.map((_, k) => this.zeugFrei(k)); while (!frei[i % 3]) i++; i %= 3; if (i === this.hd.wz) { if (!still) this.ton.tipp(.7); return; } this.hd.nimm(i); if (!still) { this.ton.zeug?.(i); this.puls(.5, 50); this.gesehen.zeug = 1; }
  },
  zeugFrei(k) { return !k || this.alleFrei || this.nacht > [0, 2, 3][k]; },
  loslassen(L) {
    const e = this.gegriffen; this.gegriffen = null; if (!e || e.z !== 'hand') return; const v = this.eing.xr ? L.v.clone().multiplyScalar(1.7) : V().copy(this.eing.blick).multiplyScalar(12).add(V(0, 2.5, 0));
    e.z = 'flug'; e.t = 0; e.v.copy(v); e.wurf = v.length() > 3.2; e.scharf = e.A.knall && e.wurf; e.traf = null; this.ton.zisch(L.p, .4); if (e.wurf) this.ton.murren(e.p, 'kruemel', 1.2);
  },
  // Ein Schlag trifft ein Wesen
  hauen(e, m, xr) {
    const H = this.hd, W = this.wesen, Z = ZEUG[H.wz], wum = this.wuT > 0, v = Math.min(H.tempo, 11), pf = Z.id === 'pfanne', oben = !pf && H.kv.y < -.5 * H.tempo, lebt = e.hp > 0;
    let dm = SCHADEN[H.stufe] * clamp(v / 5, .45, 1.6) * (oben ? 1.45 : 1) * (wum ? 3 : 1) * [1, .55, .7][H.wz]; if (this.hat('feder')) dm *= 1.25; dm *= 1 + (this.hat('feder') > 1 ? .25 * (this.hat('feder') - 1) : 0); if (this.hat('eisen')) e.trocken = Math.min(1, e.trocken + .38); if (this.hat('voll') && v > 8) { dm *= 2; if (lebt) this.fx.wort(16, m.clone().setY(m.y + 1.1)); }
    const dir = H.kv.clone().normalize().multiplyScalar(v * (wum ? 1.4 : pf ? 1.75 : .95)); if (pf) { const n = H.flach.clone().multiplyScalar(Math.sign(H.flach.dot(H.kv)) || 1); dir.normalize().lerp(n, .45).normalize().multiplyScalar(v * (wum ? 2 : 1.75)); }
    e.hcd = this.t + .3; dir.y = Math.max(dir.y, pf ? 2.6 : .5); if (this.hat('gummi')) e.kl = 3; if (pf) { e.weitP = e.p.clone(); }
    W.delle(e, H.k, clamp(.55 + v * .07, .6, 1.25) * (pf ? 1.15 : 1)); W.treffer(e, dm, oben ? 'oben' : 'hammer', oben ? null : dir); if (pf && e.z === 'flug') { e.wurf = v > 4; if (this.hat('flummi')) e.hops = 3; } else if (this.hat('flummi') && e.z === 'flug') e.hops = 2;
    pf ? this.ton.pfanne(m, v / 9) : this.ton.hau(m, v / 9); this.puls(1, 55 + v * 7); this.stop = .035 + (e.hp <= 0 ? .045 : 0); if (!wum) H.kv.multiplyScalar(e.A.masse > 2 ? .1 : .4);
    const R = RUFE[Z.id]; if (lebt && e.hp <= 0) this.fx.wort(oben ? R[0] : R[1], m.clone().setY(m.y + .7)); else if (e.A.masse > 2 && Math.random() < .5) this.fx.wort(R[2], m.clone().setY(m.y + 1));
  },
  walzen(dt, xr) { // Teigwalze: tief halten und schieben
    const H = this.hd, W = this.wesen, k = H.k, b = ZEUG[2].b * H.gr, h = k.y - hoehe(k.x, k.z), laeuft = Math.hypot(H.kv.x, H.kv.z), auf = h < .55 * H.gr && laeuft > .7; this.rollt = (this.rollt || 0) + ((auf ? 1 : 0) - (this.rollt || 0)) * (1 - Math.exp(-dt * 12)); if (!auf) return;
    if ((this.rollW = (this.rollW || 0) + laeuft * dt) > .55) { this.rollW = 0; this.ton.rollen?.(k, clamp(laeuft / 5, .2, .8)); this.puls(.22, 24); if (h < .35 * H.gr) this.fx.spritzer(V(k.x, k.y - h + .05, k.z), 2, (KU.staub || [.5, .33, .18]), 1.2, .04); }
    const A = V().copy(k).addScaledVector(H.quer, -b), u = V().copy(H.quer).multiplyScalar(2 * b), q = u.x * u.x + u.z * u.z || 1;
    for (const e of W.l) { if (WEG[e.z] || e.z === 'steigt' || e.A.luft || e.p.y > hoehe(e.p.x, e.p.z) + .4) continue; const t = clamp(((e.p.x - A.x) * u.x + (e.p.z - A.z) * u.z) / q), d = Math.hypot(e.p.x - A.x - u.x * t, e.p.z - A.z - u.z * t); if (d > W.r(e) * .9 + .1 * H.gr) continue;
      e.druck = 1; const klein = e.A.masse <= .6; if (e.A.knall) { W.treffer(e, .1, 'hammer', V(H.kv.x, 0, H.kv.z).normalize().multiplyScalar(5).setY(3)); continue; } const n = klein ? 99 : SCHADEN[H.stufe] * 2.4 * dt * clamp(laeuft / 3, .5, 1.5) * (this.wuT > 0 ? 3 : 1); const lebt = e.hp > 0; e.topf && (e.topf = false, W.werde(e, 'dotz')); e.cd = Math.max(e.cd, .25); if (this.hat('gummi')) e.kl = 3;
      if (klein || e.hp <= n) { W.treffer(e, 99, 'oben', null); if (lebt) { this.fx.wort(15, W.mitte(e).setY(e.p.y + 1.2)); this.ton.matsch(e.p, 1); this.puls(.9, 60); } } else { e.hp -= n; if (e.A.boss) W.phase(e, W.mitte(e)); if ((e.wt = (e.wt || 0) - dt) < 0) { e.wt = .16; e.blitz = .7; this.fx.spritzer(W.mitte(e), 3, e.A.rgb, 2, .05); this.puls(.6, 40); this.ton.matsch(e.p, .5); } if (e.A.masse < 3) { e.p.x += H.kv.x * dt * .5; e.p.z += H.kv.z * dt * .5; } else H.kv.multiplyScalar(.6); } }
  },
  bodenschlag(p, wum, f = 1) {
    const W = this.wesen, H = this.hd, r = (wum ? 3.6 + H.stufe * .3 : .9 + H.stufe * .55) * f;
    for (const e of W.l) if (AMBODEN.has(e.z)) { const d = Math.hypot(e.p.x - p.x, e.p.z - p.z) - W.r(e); if (d > (e.z === 'graebt' ? r + .5 : r) || (e.hcd || 0) > this.t) continue; if (e.A.luft && !wum) continue; e.hcd = this.t + .3; const g = e.z === 'graebt', s = (wum ? 4 + H.stufe * 2 : H.stufe - 1) + (g ? 2.5 : 0); if (g) { W.treffer(e, s, 'klumpen', null); this.fx.wort(1, p.clone().setY(p.y + 1)); continue; } if (s && !(e.A.knall && !wum)) W.treffer(e, s, 'oben', null);
      if (e.z !== 'platt' && e.z !== 'weg' && e.A.masse < (wum ? 3.4 : 3)) { W.fallen?.(e); e.z = 'flug'; e.t = 0; const q = Math.max(.6, Math.hypot(e.p.x - p.x, e.p.z - p.z)), f = wum ? 5 : 1.2 * q; e.v.set((e.p.x - p.x) / q * f, wum ? 5 : 3.4, (e.p.z - p.z) / q * f); if (this.hat('flummi')) e.hops = 2; } }
  },
  kaempfen(dt, dtR, L, R) {
    const W = this.wesen, H = this.hd, xr = this.eing.xr, wum = this.wuT > 0; if (!xr && R.Td && !['turm', 'klappe', 'plakat', 'karte'].includes(this.zeig[1]?.art) && this.eing.schwung > .32) this.eing.schwung = 0;
    if (H.tempo > 3.2) this.ton.zisch(H.k, clamp(H.tempo / 22, .08, .4)); this.hcd = Math.max(0, (this.hcd || 0) - dtR);
    if (this.bebt) { this.bebt.t -= dt; if (this.bebt.t < 0) { const b = this.bebt; this.bebt = null; this.fx.ring(b.p, b.wum ? 6 : 3.4); this.ton.boden(b.p); this.bodenschlag(b.p, b.wum, 1.7); } }
    if (H.wz === 2 && H.init) this.walzen(dt, xr); else this.rollt = 0;
    if (H.init && H.tempo > (H.wz === 2 ? 3.4 : 1.7)) {
      for (const e of W.l) { if (WEG[e.z] || (e.hcd || 0) > this.t || (e.z === 'steigt' && e.t < .5)) continue; const m = W.mitte(e), r = Math.max(W.r(e) * .85, W.h(e) * .36) + (xr ? .15 : .5); if (!H.trifft(m, r) && !(H.trifft(m.setY(e.p.y + W.h(e) * .9), W.r(e) * .7 + (xr ? .13 : .3)))) continue; this.hauen(e, m, xr); }
      for (const o of W.sp) if (!o.retour && H.trifft(o.p, (xr ? .34 : .85) + (o.kind === 'klump' ? .2 : 0))) { W.zurueck(o, H.kv.clone().normalize()); if (H.wz === 1) { o.v.multiplyScalar(1.1); o.stark = 2; } this.puls(1, 90); this.stop = .06; this.stat.retour++; this.auf.moment('retour', 9, o.p); this.gesehen.retour = 1; }
      for (const k of this.kugeln.l) if (!k.weg && (k.hcd || 0) < this.t && H.trifft(k.p, k.r + (xr ? .1 : .5))) { k.hcd = this.t + .35; const v = Math.min(H.tempo, 11), d = V(H.kv.x, 0, H.kv.z); if (d.length() < .5 * v) d.set(k.p.x - this.kopf.x, 0, k.p.z - this.kopf.z); d.normalize().multiplyScalar(v * (wum ? 2 : 1.45)).setY(wum ? 2.5 : 1.2); this.kugeln.stoss(k, d); this.ton.hau(k.p, v / 9); this.puls(1, 80); H.kv.multiplyScalar(.35); this.gesehen.kugel = 1; }
      if (H.tempo > 2.2) for (const b of BAEUME) if (!(b.w > .4) && Math.hypot(b.x - H.k.x, b.z - H.k.z) < 1.1 * b.s + .5) { const y = hoehe(b.x, b.z); if (!H.trifft(V(b.x, clamp(H.k.y, y, y + 3), b.z), .4 * b.s + (xr ? .16 : .7))) continue; b.w = 1; this.ton.stoss(H.k, .8); this.puls(.8, 70); H.kv.multiplyScalar(.2); const i = this.glitz.indexOf(b); if (i >= 0 && this.zustand !== 'nacht' && this.zustand !== 'titel') { this.glitz.splice(i, 1); this.fx.knoepfe(V(b.x, y + 2.6, b.z), 6 + Math.min(10, this.nacht)); this.ton.melodie([77, 81, 84], 'kal', .07); } }
      if (H.wz !== 2 && H.amBoden && H.kv.y < -2.6 && this.hcd <= 0) { // Bodenschlag: hinterlässt einen Abdruck
        this.hcd = .4; const p = H.k.clone(); p.y = hoehe(p.x, p.z); this.wippen.landung(p, 1.1); this.ton.boden(p); this.puls(1, wum ? 180 : 90); this.fx.spritzer(p, wum ? 34 : 10, (KU.staub || [.5, .33, .18]), wum ? 5 : 2.6, wum ? .12 : .06); if (!imGraben(p.x, p.z) && Math.hypot(p.x, p.z) < FELD - .5) this.fx.abdruck(p.x, p.z, (H.wz ? .24 : .15) * (wum ? 3.4 : 1), KU); if (wum || H.stufe > 1) this.fx.ring(p, wum ? 4.4 : .9 + H.stufe * .6); if (wum) this.stop = .05; this.bodenschlag(p, wum); if (this.hat('beben')) this.bebt = { t: .3, p, wum };
      }
      this.moebelTreffer(H, xr);
    }
    this.linkeHand(dtR, L, xr);
  },
  moebelTreffer(H, xr) { // Huhn, Karten, Filmklappe, Plakatwand
    if (H.tempo > 2.2 && this.wippen.hammer(H, xr)) { this.hcd = .4; return; }
    if (H.tempo > 2.4 && (this.hcdH || 0) < this.t && this.helfer.getroffen(null, null, H)) this.hcdH = this.t + .5;
    if (this.karten.offen && H.tempo > 2) for (const c of this.karten.l) if (c.g.visible && !c.aus && c.k >= 1) { const p = c.g.position; if (H.trifft(V(p.x, p.y + 1.3, p.z), xr ? .4 : .7)) { H.kv.multiplyScalar(.2); this.karten.nimm(c.i); this.ruh = -.6; return; } }
    if (this.zustand === 'nacht' || this.ruh < 0) return; const PM = this.PM;
    if (this.kGr > .9 && H.tempo > 1.9 && (this.zustand === 'titel' || (H.kv.y < -.45 * H.tempo && H.tempo > 2.3))) { const p = this.klappe.localToWorld(V(0, 1.75, 0)), q = this.klappe.localToWorld(V(0, 1.2, 0)); if (H.trifft(p, xr ? .5 : .9) || H.trifft(q, xr ? .42 : .8)) { H.kv.multiplyScalar(.1); this.starten(); return; } }
    if (this.pGr > .9 && H.tempo > 2.2) { const q = this.plakat.worldToLocal(H.k.clone()), a = this.plakat.worldToLocal(H.alt.clone()), rein = -(H.kv.x * Math.sin(PM.ry) + H.kv.z * Math.cos(PM.ry)), D = xr ? .28 : .7, u = clamp((a.z - D) / ((a.z - q.z) || 1)), x = a.x + (q.x - a.x) * u, y = a.y + (q.y - a.y) * u; if (rein > 1 && a.z > -.1 && q.z < D && Math.abs(x) < 1.26 && y > .65 && y < 2.1) { H.kv.multiplyScalar(.1); this.puls(1, 70); this.ton.stoss(H.k, .8); this.wechsle(clamp(Math.floor((x + 1.21) / 2.42 * this.felder.length), 0, this.felder.length - 1)); } }
  },
  linkeHand(dtR, L, xr) { // Kleine packen und werfen, sonst einen Batzen formen
    const W = this.wesen, aufTurm = ['turm', 'klappe', 'plakat', 'karte'].includes(this.zeig[0]?.art), will = L.G || (L.T && xr && !aufTurm);
    if (!this.gegriffen && (L.Gd || (L.Td && will))) { let b = null, bd = xr ? .62 : 2.3; for (const e of W.l) if (e.A.masse <= .6 && PACKBAR.has(e.z) && !e.tot) { const d = W.mitte(e).distanceTo(xr ? L.p : V().copy(this.kopf).addScaledVector(this.eing.blick, 1.3).setY(this.kopf.y - 1)); if (d < bd) { bd = d; b = e; } }
      if (b) { W.fallen?.(b); this.gegriffen = b; b.z = 'hand'; b.t = 0; if (!b.A.knall) b.gr = Math.min(b.gr, .68); this.ton.murren(b.p, 'kruemel', .9); this.puls(.8, 60, 0); this.gesehen.griff = 1; } else if (!(aufTurm && this.zeig[0]?.art === 'turm' && xr)) { this.batz = .001; this.ton.matsch(L.p, .3); } }
    if (this.gegriffen) { const e = this.gegriffen; this.batz = 0; if (e.z !== 'hand') this.gegriffen = null; else if (!will) this.loslassen(L); else { e.p.copy(L.p); e.p.y -= .26; e.ry = Math.atan2(this.kopf.x - e.p.x, this.kopf.z - e.p.z); e.druck = L.T && L.G ? 1 : .25; if (Math.random() < dtR * 1.5) this.puls(.3, 25, 0); } }
    if (this.batz > 0) { const v = this.batz; this.batz = Math.min(1, v + dtR / .45); if (v < 1 && this.batz >= 1) { this.puls(.6, 40, 0); this.ton.tipp(.8); } else if (v < 1) this.puls(.15 + v * .2, 12, 0);
      if (!will) { if (this.batz > .5) { const dick = this.perk(0) ? 1.7 : 1, v = xr ? L.v.clone().multiplyScalar(1.75) : V().copy(this.eing.blick).multiplyScalar(13).add(V(0, 2.6, 0)); if (v.length() > 1.6) { this.bauten.g.push({ typ: 'batzen', art: KU.id, p: L.p.clone(), v, t: 0, r: Math.random() * 6, gr: dick * 1.05 * (1 + .4 * this.hat('riese')), rad: 1.25 * (dick > 1 ? 1.45 : 1) * (1 + .5 * this.hat('riese')), dmg: 1.1 * dick * (1 + this.hd.stufe * .25), selbst: true, teilt: this.hat('klump') }); this.ton.zisch(L.p, .35); this.gesehen.batzen = 1; } } this.batz = 0; } }
  }
};
