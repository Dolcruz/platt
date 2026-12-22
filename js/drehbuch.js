// Das Drehbuch: Pause und Einstellungen als Blatt Papier, das vor einem schwebt. Stick der freien Hand eindrücken öffnet es überall.
import * as THREE from 'three';
import { balken, HELL, PAPIER, ROT, Tafel, TINTE } from './tafeln.js';
import { clamp, V } from './hilfe.js';
import { setzeSprache, vorschlag } from './sprache.js';
const JA = ['aus', 'an'], ALT = { sprache: null, schwer: 1, links: 0, sitz: 0, dreh: 0, rand: 2, musik: .8, laut: 1, kino: 1, zettel: 1, mr: 0 }, W = 1000, H = 1080, Z0 = 196, ZH = 70;
const ZEILEN = [['sprache', 'Sprache', ['Deutsch', 'English']], ['schwer', 'Schwierigkeit', ['Gemütlich', 'Normal', 'Wild']], ['links', 'Hammerhand', ['rechts', 'links']], ['sitz', 'Haltung', ['von allein', 'im Stehen', 'im Sitzen']], ['dreh', 'Umdrehen', ['in großen Schritten', 'in kleinen Schritten', 'stufenlos']], ['rand', 'Dunkler Rand beim Laufen', ['aus', 'sanft', 'stark']], ['musik', 'Musik'], ['laut', 'Geräusche'], ['kino', 'Kino nach jeder Nacht', JA], ['zettel', 'Zettel an den Händen', JA], ['mr', 'In deinem Zimmer spielen', JA]];
export class Drehbuch {
  offen = false; t = 0; ueber = -1;
  constructor(spiel) {
    this.s = spiel; let b = {}; try { b = JSON.parse(localStorage.getItem('platt-opt')) || {}; } catch { } this.o = { ...ALT, ...b }; this.o.sprache ??= vorschlag(); setzeSprache(this.o.sprache);
    const G = this.g = new THREE.Group(); G.visible = false; spiel.rig.add(G); this.T = new Tafel(G, .74, .74 * H / W, W / .74, { leucht: true }); const m = this.T.m.material; m.depthTest = false; m.transparent = true; m.alphaTest = .2; this.T.m.renderOrder = 70;
    const M = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, toneMapped: false }); this.p = [0, 1].map(() => { const f = new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0018, 1, 5).rotateX(-Math.PI / 2).translate(0, 0, -.5), M('#ffdf9a')), k = new THREE.Mesh(new THREE.CircleGeometry(.009, 20), M('#d94a33')); f.renderOrder = 71; k.renderOrder = 73; f.frustumCulled = k.frustumCulled = false; f.visible = k.visible = false; spiel.rig.add(f); G.add(k); return { f, k }; });
  }
  sichern() { try { localStorage.setItem('platt-opt', JSON.stringify(this.o)); } catch { } }
  anwenden() { // alles, was gewählt ist, ins Spiel geben
    const s = this.s, o = this.o; setzeSprache(o.sprache); s.eing.links = s.hd.links = !!o.links; s.kinoAn = !!o.kino; s.mzAn = !!o.zettel; s.ton.pegel(o.musik, o.laut); s.mrWahl = !!o.mr; s.sitzen?.(); s.hd.g.forEach(g => { g.p = null; }); if (this.sp !== o.sprache) { this.sp = o.sprache; s.fx.malen(s.L); s.neuMalen(); s.seite?.(); }
  }
  auf() {
    if (this.offen) return; const s = this.s, { lk, lb } = s.eing, f = V(lb?.x || 0, 0, lb?.z ?? -1); if (f.lengthSq() < .01) f.set(0, 0, -1); f.normalize(); this.offen = true; this.t = 0; this.ueber = -1; this.zieh = null; this.g.position.copy(lk).addScaledVector(f, s.eing.xr ? .82 : .74).add(V(0, s.eing.xr ? -.1 : 0, 0)); this.g.rotation.y = Math.atan2(-f.x, -f.z); this.g.visible = true; s.ton.blatt?.(); s.puls(.4, 30, 0); for (const g of s.hd.g) { g.o.material = this.hm ??= s.hd.oben(); g.o.renderOrder = 72; } this.bild(true);
    for (const m of [...s.mz, s.eti, s.ban]) m.m.visible = false; s.tab.visible = false; s.hd.faden.forEach(q => q.o.visible = q.k.visible = false);
  }
  zu() { if (!this.offen) return; const s = this.s; this.offen = false; this.g.visible = false; for (const { f, k } of this.p) f.visible = k.visible = false; for (const g of s.hd.g) { g.o.material = s.hd.hm; g.o.renderOrder = 0; } this.sichern(); s.ton.tipp(.8); s.tafeln(true); }
  setze(k, v) {
    const s = this.s, o = this.o; if (o[k] === v) return; if (k === 'mr') { const X = s.eing.xr && s.R.xr.getSession(); if (X && s.arSitzung) { o.mr = v; this.anwenden(); v ? s.arAn() : s.arAus(); this.zu(); return; } if (X && globalThis.PLATT_APP) { o.mr = v; this.anwenden(); this.zu(); s.sichern(); X.end(); return; } if (v) { this.hin = 'Dafür die Brille kurz absetzen und auf der Seite neu starten'; s.ton.nein(); return; } }
    o[k] = v; this.hin = null; this.anwenden(); if (k !== 'musik' && k !== 'laut') s.ton.tipp(1.1);
  }
  zeilen() { const xr = this.s.eing.xr; return ZEILEN.filter(([k]) => xr ? k !== 'mr' || this.s.kannAR : !['links', 'sitz', 'dreh', 'rand', 'zettel', 'mr'].includes(k)); }
  bild(immer) {
    const T = this.T, x = T.x, o = this.o; if (!T.neu(immer ? Math.random() : JSON.stringify([o, this.ueber, this.hin]))) return; T.zettel(PAPIER); x.fillStyle = 'rgba(201,64,44,.35)'; x.fillRect(74, 20, 3, H - 40); x.fillStyle = 'rgba(230,207,155,.95)'; x.save(); x.translate(W / 2, 10); x.rotate(-.03); x.fillRect(-90, -8, 180, 44); x.restore(); T.text('Drehbuch', 108, 104, 84, { col: ROT }); T.text('Kurze Drehpause', 46, W - 50, 96, { al: 'right', col: '#7d6547' }); if (this.hin) T.text(this.hin, 34, W / 2, 160, { al: 'center', col: ROT });
    this.zeilen().forEach(([k, n, w], i) => { const y = Z0 + i * ZH; if (i === this.ueber) { x.fillStyle = '#ffd166'; x.fillRect(88, y, W - 128, ZH - 4); } else { x.fillStyle = 'rgba(42,28,20,.1)'; x.fillRect(100, y + ZH - 4, W - 150, 2); } T.text(n, 50, 104, y + ZH / 2 + 1); if (w) { const v = k === 'sprache' ? +(o.sprache === 'en') : +o[k]; T.text(w[v], 50, W - 58, y + ZH / 2 + 1, { al: 'right', col: ROT }); } else { balken(x, W - 440, y + 24, 380, 20, o[k], '#c9402c'); x.fillStyle = TINTE; x.beginPath(); x.arc(W - 440 + 380 * o[k], y + 34, 19, 0, 7); x.fill(); } });
    const y = H - 104; x.fillStyle = this.ueber === 99 ? '#e0553f' : ROT; x.fillRect(270, y, W - 540, 80); T.text('Weiter drehen', 58, W / 2, y + 43, { al: 'center', col: HELL }); T.fertig();
  }
  update(dt) {
    const s = this.s, st = s.eing, [L, R] = st.h; this.t += dt; s.hd.update(Math.max(1e-4, dt), st, false); s.hd.pose(1, 'zeigen'); s.hd.pose(0, 'zeigen'); s.hd.g.forEach(g => { if (!st.xr) g.o.visible = false; }); const Zl = this.zeilen(); let u = -1, tr = null; this.g.updateMatrixWorld(true); const q = this.g.quaternion.clone().invert();
    [R, L].forEach((h, j) => { const { f, k } = this.p[j]; f.visible = k.visible = false; if (!h.da || (j && !st.xr)) return; const a = h.lo.clone().sub(this.g.position).applyQuaternion(q), d = h.ld.clone().applyQuaternion(q); if (d.z > -.05) return; const t = -a.z / d.z, X = a.x + d.x * t, Y = a.y + d.y * t; if (t < 0 || Math.abs(X) > .4 || Math.abs(Y) > .43) return; k.visible = true; k.position.set(X, Y, .002); if (st.xr) { f.visible = true; f.position.copy(h.lo); f.quaternion.setFromUnitVectors(V(0, 0, -1), h.ld); f.scale.set(1, 1, t); } const px = (X / .74 + .5) * W, py = (.5 - Y / (.74 * H / W)) * H; if (this.zieh && this.zieh.h !== h) return; if (!tr || h.T) tr = { h, px, py }; });
    if (tr) { const i = Math.floor((tr.py - Z0) / ZH); if (tr.py > H - 116 && tr.py < H - 14 && Math.abs(tr.px - W / 2) < 260) u = 99; else if (i >= 0 && i < Zl.length && tr.px > 60) u = i; }
    if (this.zieh) { if (!tr || !this.zieh.h.T) { this.zieh = null; s.ton.tipp(); } else { u = this.zieh.i; this.setze(this.zieh.k, Math.round(clamp((tr.px - W + 440) / 380) * 20) / 20); } }
    else if (tr?.h.Td && this.t > .15) { if (u === 99) { this.zu(); return; } if (u >= 0) { const [k, , w] = Zl[u]; if (!w) this.zieh = { h: tr.h, k, i: u }; else if (k === 'sprache') this.setze(k, this.o.sprache === 'en' ? 'de' : 'en'); else this.setze(k, (+this.o[k] + 1) % w.length); if (!this.offen) return; } }
    if (u !== this.ueber) { this.ueber = u; if (u >= 0 && tr) tr.h.puls(.12, 10); } this.bild(); if (this.t > .3 && (L.Sd || R.Sd || L.Bd || R.Bd)) this.zu();
  }
}
