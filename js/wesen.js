// Die Knetwesen: laufen, fliegen, graben, spucken, explodieren, kauen Zäune durch, werden platt
import * as THREE from 'three';
import { N } from './netze.js';
import { FELD, stoff } from './stoff.js';
import { aufEis, hoehe, imGraben, richtung, tor } from './gelaende.js';
import { clamp, hex, mix, noise, V, winkel } from './hilfe.js';
export const ARTEN = {
  kruemel: { name: 'Krümel', h: .72, r: .3, hp: 1, v: 1.7, geld: 3, puste: 1, takt: .9, schritt: .62, max: 60, farbe: ['#c8c640', '#4f9a58'], kau: 1, masse: .5, stimme: 'kruemel' },
  schmatz: { name: 'Schmatz', h: 1.5, r: .5, hp: 4, v: 1.02, geld: 6, puste: 2, takt: 1.4, schritt: 1.0, max: 40, farbe: ['#c9566a', '#7d3a72'], kau: 2, masse: 1, haut: 1.35, stimme: 'schmatz' },
  brocken: { name: 'Brocken', h: 2.4, r: 1, hp: 24, v: .62, geld: 20, puste: 4, takt: 1.9, schritt: 1.5, max: 14, farbe: ['#4d7791', '#2c3a63'], kau: 9, masse: 4, haut: 2, stimme: 'brocken' },
  boeller: { name: 'Böller', h: .9, r: .34, hp: 1, v: 1.95, geld: 6, puste: 0, takt: .9, schritt: .75, max: 24, farbe: ['#39465a', '#c2402f'], kau: 0, masse: .6, knall: true, stimme: 'kruemel' },
  flatter: { name: 'Flatter', h: .75, r: .42, hp: 2.4, v: 1.75, geld: 7, puste: 1, takt: 1.2, schritt: .9, max: 24, farbe: ['#8f6aa8', '#efe0bd'], kau: 0, masse: .5, luft: 1.95, stimme: 'flatter' },
  blech: { name: 'Blechkopf', h: 1.7, r: .5, hp: 6, v: .95, geld: 10, puste: 2, takt: 1.4, schritt: 1.0, max: 30, farbe: ['#d9863a', '#9a3f2a'], kau: 2, masse: 1, haut: 1.35, topf: true, stimme: 'schmatz' },
  dotz: { name: 'Blechkopf', h: 1.5, r: .5, hp: 6, v: 1.1, geld: 10, puste: 2, takt: 1.4, schritt: 1.0, max: 30, farbe: ['#d9863a', '#9a3f2a'], kau: 2, masse: 1, haut: 1.35, stimme: 'schmatz' },
  wuehler: { name: 'Wühler', h: 1.25, r: .45, hp: 5, v: 1.1, geld: 9, puste: 2, takt: 1.3, schritt: .8, max: 24, farbe: ['#7a5a86', '#3c2f54'], kau: 2, masse: 1, haut: 1.25, gräbt: true, stimme: 'schmatz' },
  spucker: { name: 'Spucker', h: 1.1, r: .56, hp: 6, v: .85, geld: 12, puste: 1, takt: 1.6, schritt: .9, max: 20, farbe: ['#3fa590', '#f0d27a'], kau: 2, masse: 1.4, spuckt: 'spucke', stimme: 'spucker' },
  koenig: { name: 'Knetkönig', h: 2.6, r: 1.05, hp: 170, v: .5, geld: 120, puste: 7, takt: 1.9, schritt: 1.6, max: 3, farbe: ['#a8487e', '#4a2560'], kau: 14, masse: 8, haut: 2.1, boss: true, stimme: 'brocken' },
  frost3: { name: 'Frostbert', h: 3.3, r: .92, hp: 210, v: .48, geld: 150, puste: 7, takt: 1.9, schritt: 1.9, max: 3, farbe: ['#f2f5f4', '#a9c6dc'], kau: 14, masse: 8, haut: 2, boss: true, spuckt: 'schnee', stimme: 'brocken' },
  frost2: { name: 'Frostbert', h: 2.35, r: .72, hp: 210, v: .72, geld: 150, puste: 5, takt: 1.7, schritt: 1.6, max: 3, farbe: ['#f2f5f4', '#a9c6dc'], kau: 9, masse: 6, haut: 1.8, boss: true, spuckt: 'schnee', stimme: 'brocken' },
  frost1: { name: 'Frostbert', h: 1.4, r: .55, hp: 210, v: 1.45, geld: 150, puste: 3, takt: 1.3, schritt: 1.4, max: 3, farbe: ['#f2f5f4', '#a9c6dc'], kau: 6, masse: 4, haut: 1.5, boss: true, stimme: 'schmatz' },
  wurmkopf: { name: 'Lulatsch', h: 1.3, r: .62, hp: 30, v: .92, geld: 14, puste: 3, takt: 1.5, schritt: 1.1, max: 14, farbe: ['#e2703a', '#b0335a'], kau: 9, masse: 5, haut: 1.5, wurm: true, stimme: 'brocken' },
  wurmglied: { name: 'Lulatsch', h: 1.1, r: .56, hp: 20, v: .92, geld: 14, puste: 0, takt: 9, schritt: 1.0, max: 24, farbe: ['#e2703a', '#b0335a'], kau: 0, masse: 5, wurm: true, stimme: 'schmatz' }
};
const D = { x: 0, z: 0 }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), sc = V(), tp = V(), dq = new THREE.Quaternion(), ax = V(), weiss = new THREE.Color(), fb = new THREE.Color();
const FXA = ['iFx', 'iD0', 'iD1', 'iD2', 'iSt'], FOLGE = [-.42, -.3, .26, .14, -.12, .06, 0]; // Stauchen und Nachfedern, ein Wert je Einzelbild
const TOT = { platt: 1, weg: 1 }, FREI = { platt: 1, weg: 1, flug: 1, hand: 1, haken: 1, graebt: 1 };
export class Wesen {
  constructor(scene, spiel) {
    this.s = spiel; this.scene = scene; this.l = []; this.sp = []; this.I = {}; this.mat = stoff({ fx: true }); for (const A of Object.values(ARTEN)) A.rgb = A.farbe.map(hex); for (const a of ['kruemel', 'schmatz', 'brocken']) this.vor(a);
    const inst = (g, n, m) => { const I = new THREE.InstancedMesh(g, m, n); I.frustumCulled = false; I.count = 0; I.visible = false; I.layers.enable(1); scene.add(I); return I; }; this.E = [0, 1, 2].map(i => inst(N['erde' + i], 24, stoff())); this.S = { spucke: inst(N.spucke, 24, stoff({ sc: 2 })), schnee: inst(N.batzen_winter, 24, stoff({ sc: 2 })) };
  }
  vor(a) { if (this.I[a + '_0']) return; const A = ARTEN[a]; for (let p = 0; p < 17; p++) for (const f of ['', '_fern']) { const o = N[`${a}_${p}${f}`], g = new THREE.BufferGeometry(); for (const k in o.attributes) g.setAttribute(k, o.attributes[k]); g.setIndex(o.index); const fx = new THREE.InstancedBufferAttribute(new Float32Array(A.max * 4), 4); fx.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iFx', fx); for (const k of ['iD0', 'iD1', 'iD2', 'iSt']) { const b = new THREE.InstancedBufferAttribute(new Float32Array(A.max * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } const I = new THREE.InstancedMesh(g, this.mat, A.max); I.setColorAt(0, weiss.set('#fff')); I.frustumCulled = false; I.visible = false; I.count = 0; I.layers.enable(1); this.scene.add(I); this.I[`${a}_${p}${f}`] = I; } }
  neu(art, ti, o = {}) {
    this.vor(art); const A = ARTEN[art], T = tor(ti), s = (Math.random() - .5) * 2.4, x = T.x - Math.sin(T.a) * s, z = T.z + Math.cos(T.a) * s, e = { art, A, p: V(x, -1.25, z), v: V(), ry: Math.atan2(-x, -z), hp: A.hp, max: A.hp, z: 'steigt', t: 0, phase: Math.random() * 8, pose: 15, trocken: 0, blitz: 0, gr: A.boss ? { koenig: 1.55, frost3: 1.25 }[art] || 1.25 : A.wurm ? 1.25 : .92 + Math.random() * .16, rnd: Math.random(), spur: (Math.random() - .5) * .9, cd: 0, tv: A.wurm ? 1 : .9 + Math.random() * .2, ton: Math.random() * 6, farbe: new THREE.Color(), sp: V(x, -1.25, z), sry: 0, sq: 1, neig: 0, kalt: 0, scd: 1.5 + Math.random() * 2, topf: !!A.topf, stufe: 0, ...o };
    e.farbe.setRGB(.9 + Math.random() * .2, .88 + Math.random() * .24, .88 + Math.random() * .24); if (o.hp) e.max = o.hp; if (A.gräbt) { e.z = 'graebt'; e.p.x *= .955; e.p.z *= .955; e.p.y = hoehe(e.p.x, e.p.z); } e.sp.copy(e.p); this.l.push(e); return e;
  }
  wurm(ti, hart, n = 11) { let v = null; const h = this.neu('wurmkopf', ti, { hp: ARTEN.wurmkopf.hp * hart, kopf: true }); v = h; for (let i = 0; i < n; i++) { const g = this.neu('wurmglied', ti, { hp: ARTEN.wurmglied.hp * hart, vor: v, phase: i * 2.2, gr: 1.25 - i * .035 }); g.p.copy(h.p); v.nach = g; v = g; g.warte = i * .85 + .6; } return h; }
  werde(e, art) { this.vor(art); e.de = null; e.art = art; e.A = ARTEN[art]; }
  get lebend() { let n = 0; for (const e of this.l) if (e.z !== 'platt' && e.z !== 'weg') n++; return n; }
  r(e) { return e.A.r * e.gr; } h(e) { return e.A.h * e.gr; }
  mitte(e, o = V()) { return o.copy(e.p).setY(e.p.y + this.h(e) * .55); }
  zielbar(e) { return !(e.z === 'platt' || e.z === 'weg' || e.z === 'hand' || e.z === 'haken' || e.z === 'graebt' || (e.z === 'steigt' && e.t < .8)); }
  // Knete gibt nach: Abdruck an der Trefferstelle (p in der Welt) und Stauchen in Schlagrichtung
  delle(e, p, k = 1) { const g = e.gr, A = e.A; dq.setFromEuler(eu.set(e.neig, e.ry, 0)).invert(); const v = V().copy(p).sub(e.p).applyQuaternion(dq).divideScalar(g); v.y -= A.h * .5; const l = Math.hypot(v.x / A.r, v.y / (A.h * .5), v.z / A.r) || 1; v.multiplyScalar(.93 / l); v.y += A.h * .5; (e.de ??= []).push([v.x, v.y, v.z, k]); if (e.de.length > 3) e.de.shift(); }
  stauch(e, dir, k = 1) { e.st = { x: dir.x, y: dir.y, z: dir.z, k: k / Math.max(1, Math.sqrt(e.A.masse * .5)), i: 0 }; }
  // Schaden. wie: hammer, oben, bolzen, klumpen, wurf, licht, wind, haken, feuer. dir: Stoßrichtung in m/s
  treffer(e, n, wie, dir) {
    if (TOT[e.z] || (e.z === 'graebt' && wie !== 'klumpen')) return false; const s = this.s, A = e.A, bruch = e.trocken > .75, still = wie === 'licht' || wie === 'feuer', p = this.mitte(e, V()), gross = A.masse * e.gr > 2.5;
    if (e.topf) { if (wie === 'bolzen' || still) { n *= .1; if (wie === 'bolzen') { s.ton.topf(p, .5); if (Math.random() < .35) s.fx.wort(2, p.clone().setY(p.y + .9), .8); e.blitz = .6; e.hp = Math.max(.5, e.hp - n); return true; } } else if (wie !== 'wind') { e.topf = false; this.werde(e, 'dotz'); s.fx.ding('topf', V(e.p.x, e.p.y + 1.35 * e.gr, e.p.z), V((dir?.x || 0) * .5 + (Math.random() - .5) * 2, 4.6, (dir?.z || 0) * .5 + (Math.random() - .5) * 2), e.gr); s.ton.topf(p, 1); s.fx.wort(2, p.clone().setY(p.y + 1)); n *= .5; } }
    if (bruch) n *= 1.8; if (e.z === 'graebt') { e.z = 'flug'; e.t = 0; e.v.set(0, 4.8, 0); s.fx.spritzer(p, 14, [.42, .26, .16], 3, .09); } e.hp -= n; if (!still || Math.random() < .3) e.blitz = 1; if (s.hat('ware') && (wie === 'bolzen' || (wie === 'klumpen' && !dir) || wie === 'klumpen')) e.trocken = Math.min(1, e.trocken + .16); if (!still && wie !== 'wind') { if (wie === 'bolzen' && Math.random() < .8) this.delle(e, tp.copy(p).addScaledVector(ax.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).normalize(), 3), .55); this.stauch(e, wie === 'oben' || !dir ? ax.set(0, 1, 0) : ax.copy(dir).setY(dir.y * .3).normalize(), clamp(.35 + n * .08, .35, 1)); }
    if (!still) s.fx.spritzer(p, e.hp <= 0 ? 12 : 5, bruch ? [.6, .5, .38] : A.rgb, 2.6, .045 * (gross ? 1.8 : 1));
    if (A.knall && wie !== 'wind') { if (dir && (wie === 'hammer' || wie === 'wurf') && dir.length() > 1.5) { e.z = 'flug'; e.t = 0; e.scharf = true; e.hp = Math.max(.1, e.hp); e.v.copy(dir).setY(Math.max(dir.y, 3)); return true; } if (e.hp <= 0) { this.knall(e, wie); return true; } }
    if (A.boss && e.hp > 0) this.phase(e, p);
    if (e.hp <= 0) {
      s.beute(e, wie, p); if (A.wurm) this.reissen(e); if (bruch && !still) { s.fx.spritzer(p, 26, [.62, .52, .4], 4, .08 * e.gr, 1.3); s.fx.wort(4, p.clone().setY(p.y + .6)); s.ton.broesel(p); e.z = 'weg'; return true; }
      if ((dir && !gross && !still && dir.length() > 1.5) || e.p.y > hoehe(e.p.x, e.p.z) + .5) { e.z = 'flug'; e.tot = true; e.t = 0; dir ? e.v.copy(dir).setY(Math.max(dir.y, 2.6)) : e.v.set(0, .5, 0); } else this.platt(e); return true;
    }
    if (dir && !gross && !still && e.z !== 'hand') { const k = wie === 'bolzen' ? .35 : 1; if (dir.length() * k > 2.4) { e.z = 'flug'; e.t = 0; e.v.copy(dir).multiplyScalar(k * .75).setY(Math.max(1.8, dir.y * k)); } else e.cd = .35; } else if (gross && !still) { e.cd = Math.max(e.cd, wie === 'oben' ? .7 : .3); e.neig = .22; }
    return true;
  }
  // Endgegner: der König spuckt Krümel aus, Frostbert verliert Kugeln
  phase(e, p) {
    const s = this.s, k = e.hp / e.max, st = k < 1 / 3 ? 2 : k < 2 / 3 ? 1 : 0; if (st <= e.stufe) return; e.stufe = st; s.ton.murren(e.p, 'brocken', 1.2); s.ton.boden(e.p); s.stop = .12;
    if (e.art.startsWith('frost')) { this.werde(e, st === 1 ? 'frost2' : 'frost1'); s.fx.spritzer(p, 60, [[.94, .96, .97], [.7, .82, .9]], 6, .16, 1.3); s.fx.wort(4, p.clone().setY(p.y + 1.6), 2); for (let i = 0; i < 2 + st; i++) s.nachwuchs(e, 'kruemel'); } else { s.fx.wort(1, p.clone().setY(p.y + 2), 2); for (let i = 0; i < 4; i++) s.nachwuchs(e, i === 3 ? 'boeller' : 'kruemel'); }
  }
  reissen(e) { if (e.vor) e.vor.nach = null; const g = e.nach; if (g && !TOT[g.z]) { g.vor = null; g.z = 'lauf'; g.t = 0; const k = g.hp / g.max; this.werde(g, 'wurmkopf'); g.kopf = true; g.hp = Math.max(6, k * g.max); let q = g; while (q) { q.tv = Math.min(1.75, q.tv * 1.12); q = q.nach; } this.s.fx.spritzer(this.mitte(g), 10, g.A.rgb, 3, .08); this.s.ton.murren(g.p, 'schmatz', 1.3); } e.nach = null; e.vor = null; }
  knall(e, wie) { if (e.z === 'weg') return; e.z = 'weg'; const s = this.s; s.stat.platt++; if (this.s.gegriffen === e) this.s.gegriffen = null; s.fx.knoepfe(this.mitte(e), e.A.geld); s.bauten.boom({ p: this.mitte(e, V()), dmg: 5.5, rad: 2.5, art: 'knall', selbst: wie !== 'bolzen' }); const d = s.kopf.distanceTo(this.mitte(e)); if (s.modus === 'boden' && !s.ko && d < 1.75) s.getroffen(e); }
  platt(e) { e.z = 'platt'; e.t = 0; e.p.y = hoehe(e.p.x, e.p.z); this.s.ton.matsch(e.p, e.A.masse * e.gr); this.s.fx.fladen(e.p.x, e.p.z, this.r(e) * 1.9, e.trocken > .7 ? [.5, .42, .32] : e.A.rgb[0]); }
  plumps(e) { const s = this.s, p = V(e.p.x, -.3, e.p.z); s.ton.plumps(p); s.fx.spritzer(p, 22, [[.3, .75, .8], [.6, .9, .95]], 4.2, .07, 1.5); s.fx.wort(7, p.clone().setY(1.3)); if (!e.tot) s.beute(e, 'wasser', p); if (e.A.knall) { e.z = 'weg'; return; } e.z = 'weg'; }
  blas(e, x, z, k, kalt, dauer) { // Wind: schiebt, und Leichtes hebt ab
    if (!this.zielbar(e)) return; const A = e.A, m = A.masse * e.gr, g = k / (m > 2.5 ? Math.sqrt(m) * 1.25 : m > .8 ? 1.15 : 1); e.wx = (e.wx || 0) + x * g; e.wz = (e.wz || 0) + z * g; const b = Math.hypot(e.wx, e.wz); if (b > 8.5) { e.wx *= 8.5 / b; e.wz *= 8.5 / b; } if (kalt) e.kalt = Math.max(e.kalt, kalt); if (!dauer) e.blitz = Math.max(e.blitz, .5); if (m < 2 && !A.luft && b > (dauer ? 7.2 : 5.4) && e.z !== 'flug') { e.z = 'flug'; e.t = 0; e.v.set(e.wx * .95, 3, e.wz * .95); e.wx = e.wz = 0; }
  }
  betaeubt(e, t, art) { if (TOT[e.z] || e.z === 'graebt' || e.A.masse > 3.5) return; if (art === 'winter') e.kalt = 4.5; if (e.p.y > hoehe(e.p.x, e.p.z) + .6) { e.z = 'flug'; e.t = 0; e.v.set(0, 1, 0); } else if (e.z !== 'flug') { e.z = 'taumel'; e.t = 0; } e.taum = t; e.schlaf = art === 'pilz'; }
  stossen(e, dt, o2 = 2) { // unterwegs gegen andere knallen
    const s = this.s, v = e.v.length(); if (v < 3) return; for (const o of this.l) if (o !== e && !FREI[o.z] && !(e.traf?.has(o)) && o.p.distanceTo(e.p) < this.r(e) + this.r(o) + .12) { (e.traf ??= new Set()).add(o); const dom = s.hat('domino'); this.treffer(o, (e.wurf ? 4 : o2) * (dom ? 2 : 1), 'wurf', e.v.clone().multiplyScalar(dom ? .85 : .6)); if (dom && o.z === 'flug') o.wurf = true; s.ton.stoss(e.p); s.fx.wort(3, this.mitte(e)); if (e.A.knall) { this.knall(e, 'wurf'); return; } if (!e.tot && !TOT[e.z]) { this.treffer(e, e.wurf ? 3 : 1, 'wurf', null); if (e.z !== 'flug') return; } }
  }
  flug(e, dt) {
    e.v.y -= 12 * dt; e.p.addScaledVector(e.v, dt); e.ry += dt * 7; const s = this.s; this.stossen(e, dt); if (e.z !== 'flug') return;
    const h = hoehe(e.p.x, e.p.z); if (Math.hypot(e.p.x, e.p.z) > FELD + .3) { if (e.p.y < -6) { s.weite?.(e); if (!e.tot) s.beute(e, 'rand', V(e.p.x * .95, .4, e.p.z * .95)); if (e.A.wurm) this.reissen(e); e.z = 'weg'; } return; }
    if (e.p.y <= h) {
      if (imGraben(e.p.x, e.p.z, -.2)) { this.plumps(e); return; } e.p.y = h; s.weite?.(e); if (e.hops > 0 && Math.hypot(e.v.x, e.v.z) > 1.2) { e.hops--; e.traf = null; e.v.y = Math.max(3.4, -e.v.y * .72); e.v.x *= .86; e.v.z *= .86; s.ton.boing(e.p); s.fx.ring?.(e.p, 1.2); if (!e.tot && e.hp > 0) { this.stauch(e, ax.set(0, 1, 0), 1); e.hp -= .6; if (e.hp <= 0) { s.beute(e, 'wurf', this.mitte(e)); e.tot = true; } } return; } if (e.scharf || (e.A.knall && e.wurf)) { this.knall(e, 'wurf'); return; } const k = Math.hypot(e.v.x, e.v.z) - e.v.y, eis = aufEis(e.p.x, e.p.z); if (e.tot) this.platt(e); else if (e.wurf || k > 8 || e.fall) this.treffer(e, e.fall || (e.wurf ? 3 : 1), 'oben', null); e.fall = 0;
      if (e.z === 'flug') { e.t = 0; e.traf = null; if (eis && Math.hypot(e.v.x, e.v.z) > 1) { e.z = 'rutsch'; e.v.y = 0; } else { e.z = e.taum > 0 ? 'taumel' : 'lauf'; e.cd = .5; } e.wurf = false; s.ton.stoss(e.p, .5); }
    }
  }
  spucken(e, Z) { // Matsch oder Schneeball auf Spieler, Turm oder Feuer
    const p = this.mitte(e, V()); p.x += Math.sin(e.ry) * this.r(e); p.z += Math.cos(e.ry) * this.r(e); const n = e.A.spuckt === 'schnee' ? 3 : 1; for (let i = 0; i < n; i++) { const d = Math.hypot(Z.x - p.x, Z.z - p.z), T = clamp(d / 7, .85, 1.7) + i * .18, v = V((Z.x - p.x) / T, (Z.y - p.y) / T + 4.5 * T, (Z.z - p.z) / T); if (i) { v.x += (Math.random() - .5) * 1.6; v.z += (Math.random() - .5) * 1.6; } this.sp.push({ p: p.clone(), v, t: 0, von: e, kind: e.A.spuckt, r: Math.random() * 6 }); } this.s.ton.spuck(p); this.s.fx.spritzer(p, 6, e.A.spuckt === 'schnee' ? [.94, .96, .97] : [.55, .8, .28], 2, .05);
  }
  zielSpuck(e) { const s = this.s, d = (x, z) => Math.hypot(x - e.p.x, z - e.p.z); if (s.modus === 'boden' && !s.ko && d(s.kopf.x, s.kopf.z) < 11) return V(s.kopf.x, s.kopf.y - .3, s.kopf.z); if (s.drin && d(s.drin.x, s.drin.z) < 14) return V(s.kopf.x, s.kopf.y - .15, s.kopf.z); let b = null, m = 9.5; for (const t of s.tuerme) { const k = d(t.x, t.z); if (k < m && !(t.kleb > 0)) { m = k; b = t; } } if (b) return V(b.x, b.y + b.meta.boden + .6, b.z); return d(0, 0) < 8.5 && !e.A.boss ? V(0, .7, 0) : null; }
  zurueck(o, dir) { // mit dem Hammer zurückgeschlagen
    o.retour = true; o.t = 0; const e = o.von, Z = e && !TOT[e.z] ? this.mitte(e) : o.p.clone().addScaledVector(dir, 9).setY(.5), d = Math.hypot(Z.x - o.p.x, Z.z - o.p.z), T = clamp(d / 15, .3, .9); o.v.set((Z.x - o.p.x) / T, (Z.y - o.p.y) / T + 4.5 * T, (Z.z - o.p.z) / T); this.s.fx.wort(8, o.p.clone(), 1); this.s.ton.retour(o.p);
  }
  geschosse(dt) {
    const s = this.s; this.sp = this.sp.filter(o => {
      o.t += dt; o.v.y -= 9 * dt; o.p.addScaledVector(o.v, dt); const h = hoehe(o.p.x, o.p.z), f = o.kind === 'schnee' ? [.94, .96, .97] : [.55, .8, .28], platsch = () => { s.fx.spritzer(o.p, 10, f, 2.6, .06); s.ton.matsch(o.p, .8); };
      if (o.retour) { for (const w of this.l) if (this.zielbar(w) && this.mitte(w, tp).distanceTo(o.p) < this.r(w) * (w.A.boss ? 1.3 : 1) + .35) { platsch(); this.treffer(w, w.A.boss ? 12 : 8, 'klumpen', V(o.v.x, 0, o.v.z).normalize().multiplyScalar(5).setY(3)); s.puls(.6, 60); return false; } }
      else {
        if (s.modus === 'boden' && !s.ko && o.p.distanceTo(tp.copy(s.kopf).setY(s.kopf.y - .25)) < .42) { platsch(); s.getroffen(o.von); return false; }
        for (const t of s.tuerme) if (Math.hypot(o.p.x - t.x, o.p.z - t.z) < 1.35 && o.p.y > t.y + 1.6 && o.p.y < t.y + t.meta.boden + 2.2) { platsch(); t.kleb = t.besetzt ? 1.6 : 7; if (t.besetzt) { s.treffT = 1; s.puls(1, 140, 0); s.puls(1, 140, 1); s.ton.autsch(); s.dellen++; s.dellT = 14; s.dellenPruefen(); } else s.ton.nein(); return false; }
        if (o.p.y < 1 && Math.hypot(o.p.x, o.p.z) < 1.1) { platsch(); s.pusten(o.von, 1); return false; }
      }
      if (o.p.y < h + .08 || o.t > 5) { platsch(); if (Math.hypot(o.p.x, o.p.z) < FELD && !imGraben(o.p.x, o.p.z)) s.fx.fladen(o.p.x, o.p.z, .5, f); return false; } return true;
    });
    this.geschossBild();
  }
  geschossBild() { for (const k in this.S) { const I = this.S[k]; let i = 0; for (const o of this.sp) if (o.kind === k && i < 24) { m4.compose(o.p, q.setFromEuler(eu.set(o.t * 7, o.r, 0)), sc.setScalar(k === 'schnee' ? .27 : 1.15)); I.setMatrixAt(i++, m4); } I.count = i; I.visible = i > 0; I.instanceMatrix.needsUpdate = true; }
  }
  update(dt, tick, n) {
    const s = this.s, L = this.l, K = s.kopf, tz = this.tanz = Math.max(0, (this.tanz || 0) - dt);
    for (const e of L) {
      const A = e.A; e.t += dt; e.blitz = Math.max(0, e.blitz - dt * 7); e.cd = Math.max(0, e.cd - dt); e.kalt = Math.max(0, e.kalt - dt); e.neig *= Math.exp(-dt * 5); if (e.druck > 0) e.druck = Math.max(0, e.druck - dt * 4); if (e.licht) { e.licht = false; e.lockt = 1.6; } else { e.trocken = Math.max(0, e.trocken - dt * .09); e.lockt = Math.max(0, (e.lockt || 0) - dt); } e.kl = Math.max(0, (e.kl || 0) - dt); const lang = (1 - .62 * e.trocken) * (e.kalt > 0 ? .5 : 1) * (e.kl > 0 ? .35 : 1);
      if ((e.ton -= dt) < 0) { e.ton = 4 + Math.random() * 7; if (e.z === 'lauf' || e.z === 'pustet') s.ton.murren(e.p, A.stimme, e.gr); }
      if (e.wx || e.wz) { if (e.z === 'flug') { e.v.x += e.wx * .5; e.v.z += e.wz * .5; e.wx = e.wz = 0; } else if (!FREI[e.z] && e.z !== 'steigt') { const X = e.p.x + e.wx * dt, Z = e.p.z + e.wz * dt; if (!A.luft && imGraben(X, Z)) { if (A.boss || A.wurm) e.wx = e.wz = 0; else { e.z = 'flug'; e.t = 0; e.v.set(e.wx, 1, e.wz); e.wx = e.wz = 0; } } else { e.p.x = X; e.p.z = Z; if (Math.hypot(X, Z) > FELD + .1 && !A.boss) { e.z = 'flug'; e.t = 0; e.v.set(e.wx, 1, e.wz); } else if (!A.luft) e.p.y = hoehe(X, Z); if (e.z === 'pustet' || e.z === 'kaut') { e.z = 'lauf'; e.F = null; } } } const f = Math.exp(-dt * 3); e.wx *= f; e.wz *= f; if (Math.abs(e.wx) + Math.abs(e.wz) < .05) e.wx = e.wz = 0; }
      if (e.warte > 0) { e.warte -= dt; e.t = 0; e.p.y = -3; continue; } if (tz > 0 && !A.boss && !e.vor && !e.nach && (e.z === 'lauf' || e.z === 'pustet' || e.z === 'kaut' || e.z === 'haut')) { if (e.z !== 'lauf') { e.z = 'lauf'; e.F = null; } e.cd = Math.max(e.cd, .1); e.t = 1; if (tick) { e.ry += (n >> 2) % 2 ? .5 : -.5; e.sp.copy(e.p); if ((n >> 1) % 2) e.sp.y += .16; e.sry = e.ry; e.pose = 8 + (n >> 1) % 4; } continue; }
      if (e.z === 'steigt') { const k = clamp(e.t / 1.3), T = Math.hypot(e.p.x, e.p.z) || 1, r = mix(FELD + .75, FELD - .7, clamp((k - .55) / .45)); e.p.x *= r / T; e.p.z *= r / T; e.p.y = mix(-1.25 - A.h * .5, hoehe(e.p.x / r * (FELD - 1), e.p.z / r * (FELD - 1)) + (A.luft || .1), clamp(k / .7)); if (k >= 1) { e.z = 'lauf'; if (!A.luft) e.p.y = hoehe(e.p.x, e.p.z); } }
      else if (e.z === 'lauf' && A.luft) this.flattern(e, dt, lang);
      else if (e.z === 'lauf' && e.vor) { // Wurmglied: immer dem Vorderen nach
        const g = e.vor, d = Math.hypot(g.p.x - e.p.x, g.p.z - e.p.z) || .01, ab = (this.r(g) + this.r(e)) * .8, a = Math.atan2(g.p.x - e.p.x, g.p.z - e.p.z); e.ry += winkel(a - e.ry) * (1 - Math.exp(-dt * 9)); if (d > ab) { const k = Math.min(d - ab, dt * 4.5); e.p.x += (g.p.x - e.p.x) / d * k; e.p.z += (g.p.z - e.p.z) / d * k; e.phase += k / (A.schritt * e.gr) * 8; } e.p.y = hoehe(e.p.x, e.p.z);
      } else if (e.z === 'lauf' || e.z === 'graebt') {
        const tiefe = e.z === 'graebt', R = Math.hypot(e.p.x, e.p.z), w = this.r(e); if (tiefe) { D.x = -e.p.x / (R || 1); D.z = -e.p.z / (R || 1); } else richtung(e.p.x, e.p.z, D); let x = D.x, z = D.z; const sx = -D.z, sz = D.x, sl = Math.sin(e.t * .7 + e.rnd * 9) * (e.kopf ? .5 : .25) + e.spur * .2 * clamp((R - 4) / 6); x += sx * sl; z += sz * sl;
        for (const o of L) if (o !== e && !FREI[o.z] !== tiefe && !(A.wurm && o.A.wurm) && !o.A.luft) { const dx = e.p.x - o.p.x, dz = e.p.z - o.p.z, d = Math.hypot(dx, dz), g = w + this.r(o); if (d < g && d > .001) { const f = (g - d) / g * 1.7 * clamp(o.A.masse / A.masse, .15, 1.6); x += dx / d * f; z += dz / d * f; } }
        if (!tiefe) for (const t of s.tuerme) { const dx = e.p.x - t.x, dz = e.p.z - t.z, d = Math.hypot(dx, dz); if (d < 1.55 + w) { x += dx / d * 1.6; z += dz / d * 1.6; } }
        const l = Math.hypot(x, z) || 1; x /= l; z /= l; e.ry += winkel(Math.atan2(x, z) - e.ry) * (1 - Math.exp(-dt * 5)); const F = tiefe ? null : s.zaunVor(e.p.x + x * (w + .25), e.p.z + z * (w + .25), w * .5), dS = Math.hypot(K.x - e.p.x, K.z - e.p.z);
        let v = A.v * e.tv * lang; if (A.spuckt && !tiefe) { e.scd -= dt; const Z = e.scd < .4 ? this.zielSpuck(e) : null; if (Z) { if (e.scd <= 0) { e.z = 'spuckt'; e.t = 0; e.Z = Z; } } if (!A.boss && R < 7) v = 0; else if (e.scd > .4 && R < 12 && !A.boss) v *= .45; }
        if (F && A.knall) this.knall(e, 'zaun'); else if (F) { e.z = 'kaut'; e.F = F; e.t = 0; } else if (A.knall && R < 1.7 + w) { s.pusten(e, 3); this.knall(e, 'feuer'); } else if (R < 1.55 + w) { e.z = 'pustet'; e.t = .2; } else if (e.cd <= 0) { let X = e.p.x + x * v * dt, Zz = e.p.z + z * v * dt; if (!tiefe && imGraben(X, Zz)) { X = e.p.x + D.x * v * dt; Zz = e.p.z + D.z * v * dt; } e.p.x = X; e.p.z = Zz; e.phase += v * dt / (A.schritt * e.gr) * 8; e.p.y = hoehe(e.p.x, e.p.z); if (!tiefe && !A.boss && A.masse < 3 && Math.random() < dt * .16 && aufEis(e.p.x, e.p.z)) { e.z = 'rutsch'; e.t = 0; e.v.set(x * 3.6, 0, z * 3.6); s.ton.stoss(e.p, .3); } }
        if (tiefe) { if (tick && n % 3 === 0) s.fx.spritzer(tp.copy(e.p).setY(e.p.y + .3), 1, [.42, .26, .16], 1.4, .06); if (R < 4.6 || (s.modus === 'boden' && !s.ko && dS < 1.7)) { e.z = 'flug'; e.t = 0; e.v.set(0, 3.2, 0); s.fx.spritzer(this.mitte(e), 16, [.42, .26, .16], 3, .09); s.ton.wuehl(e.p); } }
        else if (A.haut && s.modus === 'boden' && !s.ko && dS < A.haut + w * .5 && e.cd <= 0 && e.z === 'lauf') { e.z = 'haut'; e.t = 0; }
      } else if (e.z === 'spuckt') { const Z = e.Z; e.ry += winkel(Math.atan2(Z.x - e.p.x, Z.z - e.p.z) - e.ry) * (1 - Math.exp(-dt * 7)); if (e.t > .85 && !e.los) { e.los = true; this.spucken(e, this.zielSpuck(e) || Z); } if (e.t > 1.25) { e.los = false; e.z = 'lauf'; e.t = 0; e.scd = (A.boss ? 3.2 : 3) + Math.random() * 1.6; } }
      else if (e.z === 'haut') { const a = Math.atan2(K.x - e.p.x, K.z - e.p.z); if (e.t < .5) e.ry += winkel(a - e.ry) * (1 - Math.exp(-dt * 8)); if (e.t > .62 && !e.hat) { e.hat = true; if (s.modus === 'boden' && Math.hypot(K.x - e.p.x, K.z - e.p.z) < A.haut + this.r(e) * .6 + .35) s.getroffen(e); } if (e.t > 1.5) { e.z = 'lauf'; e.cd = .1; e.hat = false; if (Math.hypot(K.x - e.p.x, K.z - e.p.z) < 2.4) e.cd = .8; } }
      else if (e.z === 'kaut') { if (e.t > .7) { e.t = 0; s.kauen(e.F, A.kau * lang); s.ton.knabber(e.p); } if (e.F.hp <= 0) { e.z = 'lauf'; e.F = null; } }
      else if (e.z === 'pustet') { e.ry += winkel(Math.atan2(-e.p.x, -e.p.z) - e.ry) * .2; if (A.luft) e.p.y += (hoehe(e.p.x, e.p.z) + 1.1 + .15 * Math.sin(e.t * 9) - e.p.y) * (1 - Math.exp(-dt * 4)); if (e.t > A.takt / lang) { e.t = 0; s.pusten(e); } if (Math.hypot(e.p.x, e.p.z) > 2.2 + this.r(e)) e.z = 'lauf'; }
      else if (e.z === 'flug') { this.flug(e, dt); if (e.taum > 0) e.taum -= dt; }
      else if (e.z === 'rutsch') { const f = Math.exp(-dt * (aufEis(e.p.x, e.p.z) ? .55 : 3.4)); e.v.multiplyScalar(f); const X = e.p.x + e.v.x * dt, Z = e.p.z + e.v.z * dt; for (const t of s.tuerme) if (Math.hypot(X - t.x, Z - t.z) < 1.5 + this.r(e)) e.v.multiplyScalar(-.4); e.p.x += e.v.x * dt; e.p.z += e.v.z * dt; e.p.y = hoehe(e.p.x, e.p.z); e.ry += dt * e.v.length() * .9; this.stossen(e, dt); if (e.z === 'rutsch') { if (Math.hypot(e.p.x, e.p.z) > FELD) { e.z = 'flug'; e.v.y = 1; } else if (e.v.length() < .7) { e.z = e.taum > 0 ? 'taumel' : 'lauf'; e.t = 0; e.cd = .5; e.traf = null; } } }
      else if (e.z === 'taumel') { e.taum -= dt; e.p.y = hoehe(e.p.x, e.p.z); if (e.schlaf && tick && n % 9 === 0) s.fx.spritzer(this.mitte(e).setY(e.p.y + this.h(e)), 1, [.75, .5, .85], .6, .05); if (e.taum <= 0) { e.z = 'lauf'; e.t = 0; } }
      else if (e.z === 'platt' && e.t > 2.2) e.z = 'weg';
      if (e.A.knall && e.z === 'hand') { e.lunte = (e.lunte ?? 5) - dt; if (e.lunte < 0) this.knall(e, 'hand'); }
      if (tick || e.z === 'flug' || e.z === 'hand' || e.z === 'haken') { e.sp.copy(e.p); e.sry = e.ry; } if (tick && e.st) { e.st.w = FOLGE[e.st.i++] * e.st.k; if (e.st.i >= FOLGE.length) e.st = null; }
      if (tick) { const f = Math.floor(e.t * 12), z = e.z; e.pose = z === 'lauf' ? Math.floor(e.phase) % 8 : z === 'platt' ? 12 + Math.min(2, f) : z === 'steigt' ? (A.luft ? n % 8 : 15 + (n >> 1) % 2) : z === 'flug' || z === 'hand' || z === 'haken' || z === 'rutsch' ? 15 + (n >> 1) % 2 : z === 'taumel' ? (e.schlaf ? 8 : 15 + (n >> 2) % 2) : z === 'haut' ? (e.t < .5 ? 10 : 9 + (f > 9)) : z === 'spuckt' ? (e.t < .3 ? 9 : e.t < .85 ? 10 : 11) : A.luft && z === 'pustet' ? n % 8 : 8 + (n >> 1) % 4; e.sq = z === 'platt' && e.t > 1.7 ? clamp((2.2 - e.t) * 2) : 1; if (z === 'haut') e.neig = e.t < .5 ? -.25 : e.t < .8 ? .45 : 0; if (z === 'rutsch') e.neig = -1.15; if (z === 'taumel') e.neig = e.schlaf ? .3 : .14 * Math.sin(n * .8); }
    }
    this.l = L.filter(e => e.z !== 'weg'); this.geschosse(dt);
  }
  flattern(e, dt, lang) { // Nachtfalter: kommen durch die Luft, Licht lockt sie an
    const s = this.s, K = s.kopf, A = e.A, R = Math.hypot(e.p.x, e.p.z); let zx = 0, zz = 0, h = R < 3.4 ? 1.1 : A.luft, v = A.v * e.tv * lang; const lt = e.lockt > 0 ? e.lampe : null; if (lt) { const a = this.s.t * 1.7 + e.rnd * 6; zx = lt.x + Math.sin(a) * 2.1; zz = lt.z + Math.cos(a) * 2.1; h = 3.4; v *= 1.25; }
    e.stz = Math.max(0, (e.stz ?? 1.5) - dt); const dK = Math.hypot(K.x - e.p.x, K.z - e.p.z), nah = !lt && e.stz <= 0 && !s.ko && ((s.modus === 'boden' && dK < 5) || (s.drin && dK < 7)); if (nah) { zx = K.x; zz = K.z; h = K.y - .45 - hoehe(e.p.x, e.p.z); v *= 1.7; if (e.p.distanceTo(tp.copy(K).setY(K.y - .35)) < .75) { e.stz = 4 + Math.random() * 3; s.getroffen(e); } }
    const a = Math.atan2(zx - e.p.x, zz - e.p.z) + (nah ? 0 : Math.sin(e.t * 1.1 + e.rnd * 9) * .75 * clamp((R - 3) / 6)); e.ry += winkel(a - e.ry) * (1 - Math.exp(-dt * 4)); if (e.cd <= 0) { e.p.x += Math.sin(e.ry) * v * dt; e.p.z += Math.cos(e.ry) * v * dt; } const y = hoehe(e.p.x, e.p.z) + h + .22 * Math.sin(e.t * 2.3 + e.rnd * 9); e.p.y += (y - e.p.y) * (1 - Math.exp(-dt * (nah ? 5 : 2.2))); e.phase += dt * 15; if (!nah && !lt && R < 1.5 + this.r(e)) { e.z = 'pustet'; e.t = 0; } if ((e.fl = (e.fl || 0) - dt) < 0) { e.fl = .9; s.ton.fluegel(e.p); }
  }
  draw(kopf, massstab) {
    for (const k in this.I) this.I[k].count = 0; const me = [0, 0, 0];
    for (const e of this.l) {
      if (e.z === 'graebt') { const i = (this.s.eTick >> 1) + (e.rnd * 9 | 0), k = i % 3; if (me[k] < 24) { m4.compose(tp.copy(e.sp).setY(e.sp.y - .06), q.setFromEuler(eu.set(0, e.rnd * 6 + i, 0)), sc.setScalar(.9 + .2 * ((i * 7) % 3) / 2)); this.E[k].setMatrixAt(me[k]++, m4); } continue; }
      if (e.warte > 0) continue; const fern = massstab > 5 ? !e.A.boss : e.sp.distanceTo(kopf) > (e.A.boss ? 14 : 8) * this.s.sparen, I = this.I[`${e.art}_${fern && e.pose < 8 ? e.pose & 6 : e.pose}${fern ? '_fern' : ''}`]; if (I.count >= e.A.max) continue; const i = I.count++, hin = e.z === 'flug' || e.z === 'hand' || e.z === 'haken' ? e.dreh || 0 : 0; q.setFromEuler(eu.set(e.neig + hin, e.sry, 0)); const g = e.gr * e.sq; m4.compose(tp.copy(e.sp).setY(e.sp.y - .02 + (e.z === 'rutsch' ? .25 : 0)), q, sc.set(g, g, g)); I.setMatrixAt(i, m4); fb.copy(e.farbe); if (e.kalt > 0) fb.setRGB(fb.r * .55, fb.g * .85, fb.b * 1.35); I.setColorAt(i, fb); const at = I.geometry.attributes, platt = e.pose > 11 && e.pose < 15; at.iFx.setXYZW(i, e.trocken, e.blitz * .8 + (e.scharf || (e.z === 'hand' && e.A.knall) ? .35 * (Math.floor(this.s.t * 8) % 2) : 0), e.A.h, e.rnd);
      for (let k = 0; k < 3; k++) { const d = platt ? null : e.de?.[k]; d ? at['iD' + k].setXYZW(i, d[0], d[1], d[2], d[3]) : at['iD' + k].setW(i, 0); }
      if (e.st?.w && !platt) { dq.copy(q).invert(); ax.set(e.st.x, e.st.y, e.st.z).applyQuaternion(dq).normalize(); at.iSt.setXYZW(i, ax.x, ax.y, ax.z, e.st.w); } else if (e.z === 'flug' && e.v.lengthSq() > 9) { dq.copy(q).invert(); ax.copy(e.v); const l = ax.length(); ax.divideScalar(l).applyQuaternion(dq); at.iSt.setXYZW(i, ax.x, ax.y, ax.z, Math.min(.45, l * .035)); } else if (e.druck > 0 && !platt) at.iSt.setXYZW(i, 0, 1, 0, -.62 * Math.min(1, e.druck)); else at.iSt.setW(i, 0);
    }
    for (const k in this.I) { const I = this.I[k]; I.visible = I.count > 0; if (I.visible) { I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; for (const k of FXA) I.geometry.attributes[k].needsUpdate = true; } } this.E.forEach((I, i) => { I.count = me[i]; I.visible = me[i] > 0; I.instanceMatrix.needsUpdate = true; });
  }
}
