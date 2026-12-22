// Das Regie-Huhn und die blauen Knetkumpel: laufen neben dem Spiel her, reden rein und helfen manchmal sogar
import * as THREE from 'three';
import { N } from './netze.js';
import { stoff } from './stoff.js';
import { FELD } from './stoff.js';
import { hoehe, imGraben } from './gelaende.js';
import { netz } from './welt.js';
import { HELL, PAPIER, Tafel, TINTE } from './tafeln.js';
import { clamp, V, winkel } from './hilfe.js';
const HP = { x: -.78, z: 2.02 }, dreh = (o, a, k) => { o.ry += winkel(a - o.ry) * k; };
export class Helfer {
  constructor(scene, spiel) {
    this.s = spiel; this.scene = scene; this.stuhl = netz(N.regiestuhl); this.stuhl.scale.setScalar(1.25); scene.add(this.stuhl); const h = this.h = { o: netz(N.huhn_0, stoff({ sc: 1.5 })), p: V(), ry: 0, z: 'sitzt', t: 0, pose: 0, gr: 1.05, v: V() }; h.o.scale.setScalar(h.gr); scene.add(h.o);
    this.bl = new Tafel(scene, 1.5, .52, 420, { leucht: true }); this.bl.m.visible = false; this.bl.m.renderOrder = 30; this.reihe = []; this.k = []; this.eier = Array.from({ length: 3 }, () => { const o = netz(N.ei, stoff({ sc: 3, tiefe: .3 })); o.visible = false; o.scale.setScalar(1.8); scene.add(o); return { o, an: false, v: V() }; }); this.eiT = 6; this.platz();
  }
  platz() { const y = hoehe(HP.x, HP.z); this.stuhl.position.set(HP.x, y, HP.z); this.stuhl.rotation.y = .32; const h = this.h; h.p.set(HP.x, y + .58, HP.z + .03); h.ry = .32; h.z = 'sitzt'; }
  // Reden: Blase über dem Kopf, Wort für Wort, dazu Gegacker
  sag(t, dauer = 0, vor = false) { if (!t || this.s.stumm) return; if (vor) { this.reihe = []; this.rede = null; } if (this.reihe.length < 4 && this.rede?.t !== t && !this.reihe.some(r => r.t === t)) this.reihe.push({ t, d: dauer || 1.7 + t.length * .052 }); }
  still() { this.reihe = []; if (this.rede) this.rede.z = 99; }
  reden(dt, tick, n) {
    const h = this.h, B = this.bl; if (!this.rede && this.reihe.length && h.z === 'sitzt') { this.rede = { ...this.reihe.shift(), z: 0, w: 0 }; } const r = this.rede; if (!r) { B.m.visible = false; return; } r.z += dt; const W = (r.L ??= B.uebersetzt(r.t)).split(' '); if (tick && r.w < W.length && n % 2 === 0) { r.w = Math.min(W.length, r.w + 1); if (r.w % 2) this.s.ton.gack(h.p); this.male(W.slice(0, r.w).join(' '), r.L); }
    if (r.z > r.d || h.z !== 'sitzt') { this.rede = null; B.m.visible = false; return; } B.m.visible = r.w > 0 && !this.s.fahrt; const K = this.s.kopf, s = this.s.massstab > 2 ? 9 * (this.s.massstab / 20) ** .8 : clamp(h.p.distanceTo(K) * .34, .8, 1.7); B.m.scale.setScalar(s * (r.z < .1 ? 1.12 : 1)); B.m.position.set(h.p.x, h.p.y + 1.12 * h.gr + .3 * s, h.p.z); B.m.lookAt(K);
  }
  male(t, ganz) { const T = this.bl, x = T.x, H = T.H - 34; T.neu(Math.random()); x.fillStyle = '#7a3a20'; const blase = (a, b) => { x.beginPath(); x.roundRect(8 + a, 6 + b, T.W - 16, H - 8, 40); x.fill(); x.beginPath(); x.moveTo(T.W * .44 + a, H - 6 + b); x.lineTo(T.W * .5 + a, T.H - 4 + b); x.lineTo(T.W * .56 + a, H - 6 + b); x.fill(); }; blase(3, 4); x.fillStyle = '#fbf3df'; blase(0, 0); let p = 58; const passt = () => { x.font = `${p}px "Caveat Brush", cursive`; let z = 1, l = ''; for (const w of ganz.split(' ')) { const q = l ? l + ' ' + w : w; if (x.measureText(q).width > T.W - 60 && l) { z++; l = w; } else l = q; } return z; }; let z = passt(); while (z * p * 1.05 > H - 34 && p > 26) { p -= 2; z = passt(); } T.roh = true; T.text(t, p, T.W / 2, H / 2 - (z - 1) * p * .525 + 2, { al: 'center', max: T.W - 60, zeil: 1.05, col: TINTE }); T.roh = false; T.fertig(); }
  // Kumpel
  mannschaft(n) { while (this.k.length < n) { const o = netz(N.kumpel_0, stoff({ sc: 1.6 })); this.scene.add(o); const a = this.k.length * 2.1 + .8, p = V(Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4); p.y = hoehe(p.x, p.z); this.k.push({ o, p, ry: 0, z: 'lauf', t: 0, ph: 0, gr: 1.05, v: V(), cd: 0, a }); } while (this.k.length > n) this.scene.remove(this.k.pop().o); }
  kumpel(e, dt, tick, n) {
    const s = this.s, W = s.wesen; e.t += dt; e.cd -= dt; if (e.z === 'flug') { e.v.y -= 12 * dt; e.p.addScaledVector(e.v, dt); e.ry += dt * 9; const h = hoehe(e.p.x, e.p.z); if (Math.hypot(e.p.x, e.p.z) > FELD || imGraben(e.p.x, e.p.z, -.2)) { if (e.p.y < -3) { const a = Math.random() * 6; e.p.set(Math.cos(a) * 2.2, 6, Math.sin(a) * 2.2); e.v.set(0, 0, 0); } } else if (e.p.y < h) { e.p.y = h; e.z = 'platt'; e.t = 0; s.ton.matsch(e.p, .6); } return; } if (e.z === 'platt') { if (e.t > 1.3) { e.z = 'lauf'; s.ton.murren(e.p, 'kruemel', .8); } return; }
    let Z = null, m = 13; if (s.zustand === 'nacht') for (const w of W.l) if (W.zielbar(w) && !(w.A.luft && w.p.y > 1.9) && !w.A.knall) { const f = Math.hypot(w.p.x, w.p.z), d = Math.hypot(w.p.x - e.p.x, w.p.z - e.p.z); if (f < 14 && d + f * .4 < m) { m = d + f * .4; Z = w; } } let zx, zz, stop = .3; if (Z) { zx = Z.p.x; zz = Z.p.z; stop = W.r(Z) + .5; } else { const a = e.a + s.t * .12; zx = Math.cos(a) * 2.7; zz = Math.sin(a) * 2.7; }
    const dx = zx - e.p.x, dz = zz - e.p.z, d = Math.hypot(dx, dz); if (e.z === 'haut') { if (e.t > .3 && !e.los) { e.los = true; if (Z && d < stop + .6) { const dir = V(dx / d * 4.5, 2.4, dz / d * 4.5); W.treffer(Z, 1.5 + s.nacht * .35, 'kumpel', dir); s.ton.hau(e.p, .2); } } if (e.t > .7) { e.z = 'lauf'; e.cd = .35; } return; } if (d > stop) { const v = Z ? 3.1 : 1.2; let x = e.p.x + dx / d * v * dt, z = e.p.z + dz / d * v * dt; const r = Math.hypot(x, z); if (r < 1.7) { const k = 1.7 / r; x = x * k - dz / d * v * dt; z = z * k + dx / d * v * dt; } if (imGraben(x, z)) { e.cd = .4; } else { e.p.x = x; e.p.z = z; } dreh(e, Math.atan2(dx, dz), 1 - Math.exp(-dt * 9)); e.ph += v * dt / .75 * 8; } else if (Z && e.cd <= 0) { e.z = 'haut'; e.t = 0; e.los = false; } e.p.y = hoehe(e.p.x, e.p.z); e.steht = d <= stop;
  }
  getroffen(p0, v, H) { // der Hammer nimmt keine Rücksicht
    const h = this.h, s = this.s, m = V(h.p.x, h.p.y + .45, h.p.z); if (h.z === 'sitzt' && H.trifft(m, s.eing.xr ? .42 : .75)) { h.z = 'platt'; h.t = 0; this.rede = null; s.ton.gack(h.p, 1); s.ton.matsch(h.p, 1); s.fx.wort(21, m.clone().setY(m.y + 1), 1.1); s.fx.spritzer(m, 14, [[.95, .92, .84], [.85, .25, .2]], 3, .05); s.puls(1, 90); H.kv.multiplyScalar(.3); h.n = (h.n || 0) + 1; if (h.n === 3 && !s.gesehen.goldei) { s.gesehen.goldei = 1; s.fx.knoepfe(m, 30); } return true; }
    for (const e of this.k) if (e.z !== 'flug' && e.z !== 'platt' && H.trifft(V(e.p.x, e.p.y + .45, e.p.z), s.eing.xr ? .38 : .6)) { e.z = 'flug'; e.t = 0; e.v.copy(H.kv).multiplyScalar(.8).setY(Math.max(3, H.kv.y)); s.ton.hau(e.p, .5); s.ton.boing(e.p); s.puls(.8, 60); return true; } return false;
  }
  ei(dt) { // Hühnerhilfe
    const s = this.s, n = s.hat('huhn'); if (!n || s.zustand !== 'nacht') return; this.eiT -= dt; if (this.eiT < 0 && this.h.z === 'sitzt') { let b = null, m = 0; for (const w of s.wesen.l) if (s.wesen.zielbar(w) && !w.A.luft) { const r = Math.hypot(w.p.x, w.p.z); if (r > 15 || r < 2.6) continue; let k = 0; for (const o of s.wesen.l) if (o.p.distanceTo(w.p) < 2.6) k++; k += (15 - r) * .15; if (k > m) { m = k; b = w; } } const E = this.eier.find(e => !e.an); if (b && E) { this.eiT = 13 / n; E.an = true; E.o.visible = true; E.o.position.copy(this.h.p).setY(this.h.p.y + .8); const T = 1.15; E.v.set((b.p.x - E.o.position.x) / T, (b.p.y - E.o.position.y) / T + 6 * T, (b.p.z - E.o.position.z) / T); s.ton.gack(this.h.p, 1); } else this.eiT = 1; }
    for (const E of this.eier) if (E.an) { E.v.y -= 12 * dt; E.o.position.addScaledVector(E.v, dt); E.o.rotation.x += dt * 8; const p = E.o.position; if (p.y < hoehe(p.x, p.z) + .1) { E.an = E.o.visible = false; s.bauten.boom({ p: p.clone(), dmg: 5 + s.nacht, rad: 2.6, art: 'popcorn', selbst: false }); } }
  }
  update(dt, tick, n) {
    const s = this.s, h = this.h, K = s.kopf; h.t += dt; this.ei(dt); if (s.zustand !== 'nacht') for (const E of this.eier) if (E.an) E.an = E.o.visible = false; this.mannschaft(s.hat('kumpel')); for (const e of this.k) this.kumpel(e, dt, tick, n); this.reden(dt, tick, n);
    if (h.z === 'sitzt') { const a = Math.atan2(K.x - h.p.x, K.z - h.p.z); if (s.massstab < 2) dreh(h, .32 + clamp(winkel(a - .32), -1.3, 1.3), 1 - Math.exp(-dt * 4)); } else if (h.z === 'platt' && h.t > 2.4) { h.z = 'sitzt'; h.t = 0; s.ton.gack(h.p, 1); this.sag(s.spruch('platt'), 0, true); }
    if (!tick) return; const G = h.z === 'platt' ? 12 + Math.min(2, h.t * 12 | 0) : this.rede && this.rede.w < (this.rede.L || '').split(' ').length ? 8 + (n >> 1) % 4 : s.zustand === 'nacht' && h.t < 1 ? 15 + (n >> 1) % 2 : n % 40 < 4 ? (n % 40) >> 1 : 0; if (G !== h.pose) { h.pose = G; h.o.geometry = N['huhn_' + G]; } h.o.position.copy(h.p); if (h.z === 'platt') h.o.position.y -= .02; h.o.rotation.y = h.ry;
    for (const e of this.k) { const q = e.z === 'flug' ? 15 + (n >> 1) % 2 : e.z === 'platt' ? 12 + Math.min(2, e.t * 12 | 0) : e.z === 'haut' ? (e.t < .3 ? 10 : 9) : e.steht ? 0 : Math.floor(e.ph) % 8; e.o.geometry = N['kumpel_' + q]; e.o.position.copy(e.p); e.o.rotation.y = e.ry; }
  }
}
