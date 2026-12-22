// Die Knetwesen: laufen zum Feuer, kauen Zäune durch, fliegen, werden platt
import * as THREE from 'three';
import { N } from './netze.js';
import { FELD, stoff } from './stoff.js';
import { hoehe, richtung, tor } from './gelaende.js';
import { clamp, hex, mix, V, winkel } from './hilfe.js';
export const ARTEN = {
  kruemel: { h: .72, r: .3, hp: 1, v: 1.7, geld: 3, puste: 1, takt: .9, schritt: .62, max: 60, farbe: ['#c8c640', '#4f9a58'], kau: 1, masse: .5 },
  schmatz: { h: 1.5, r: .5, hp: 4, v: 1.02, geld: 6, puste: 2, takt: 1.4, schritt: 1.0, max: 40, farbe: ['#c9566a', '#7d3a72'], kau: 2, masse: 1, haut: 1.35 },
  brocken: { h: 2.4, r: 1, hp: 24, v: .62, geld: 20, puste: 4, takt: 1.9, schritt: 1.5, max: 14, farbe: ['#4d7791', '#2c3a63'], kau: 9, masse: 4, haut: 2 }
};
const D = { x: 0, z: 0 }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), sc = V(), tp = V(), weiss = new THREE.Color();
export class Wesen {
  constructor(scene, spiel) {
    this.s = spiel; this.l = []; this.I = {}; const mat = stoff({ fx: true });
    for (const [a, A] of Object.entries(ARTEN)) { A.rgb = A.farbe.map(hex); for (let p = 0; p < 17; p++) for (const f of ['', '_fern']) { const o = N[`${a}_${p}${f}`], g = new THREE.BufferGeometry(); for (const k in o.attributes) g.setAttribute(k, o.attributes[k]); g.setIndex(o.index); const fx = new THREE.InstancedBufferAttribute(new Float32Array(A.max * 4), 4); fx.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iFx', fx); const I = new THREE.InstancedMesh(g, mat, A.max); I.setColorAt(0, weiss.set('#fff')); I.frustumCulled = false; I.visible = false; I.count = 0; I.layers.enable(1); scene.add(I); this.I[`${a}_${p}${f}`] = I; } }
  }
  neu(art, ti, o = {}) {
    const A = ARTEN[art], T = tor(ti), s = (Math.random() - .5) * 2.4, x = T.x - Math.sin(T.a) * s, z = T.z + Math.cos(T.a) * s, e = { art, A, p: V(x, -1.25, z), v: V(), ry: Math.atan2(-x, -z), hp: A.hp, max: A.hp, z: 'steigt', t: 0, phase: Math.random() * 8, pose: 15, trocken: 0, blitz: 0, gr: .92 + Math.random() * .16, rnd: Math.random(), spur: (Math.random() - .5) * .9, cd: 0, tv: .9 + Math.random() * .2, ton: Math.random() * 6, farbe: new THREE.Color().setHSL(0, 0, 1), sp: V(x, -1.25, z), sry: 0, sq: 1, neig: 0, ...o };
    e.farbe.setRGB(.9 + Math.random() * .2, .88 + Math.random() * .24, .88 + Math.random() * .24); if (o.hp) e.max = o.hp; e.sp.copy(e.p); this.l.push(e); return e;
  }
  get lebend() { let n = 0; for (const e of this.l) if (e.z !== 'platt') n++; return n; }
  r(e) { return e.A.r * e.gr; } h(e) { return e.A.h * e.gr; }
  mitte(e, o = V()) { return o.copy(e.p).setY(e.p.y + this.h(e) * .55); }
  // Schaden. wie: hammer, oben, bolzen, klumpen, wurf, licht. dir: Stoßrichtung in m/s
  treffer(e, n, wie, dir) {
    if (e.z === 'platt' || e.z === 'weg') return false; const s = this.s, bruch = e.trocken > .75; if (bruch) n *= 1.8; e.hp -= n; e.blitz = 1; const p = this.mitte(e, V()), gross = e.A.masse * e.gr > 2.5;
    if (wie !== 'licht') s.fx.spritzer(p, e.hp <= 0 ? 12 : 5, bruch ? [.6, .5, .38] : e.A.rgb, 2.6, .045 * (gross ? 1.8 : 1));
    if (e.hp <= 0) {
      s.beute(e, wie, p); if (bruch && wie !== 'licht') { s.fx.spritzer(p, 26, [.62, .52, .4], 4, .08 * e.gr, 1.3); s.fx.wort(4, p.clone().setY(p.y + .6)); s.ton.broesel(p); e.z = 'weg'; return true; }
      if (dir && !gross && (wie === 'hammer' || wie === 'klumpen' || wie === 'bolzen') && dir.length() > 1.5) { e.z = 'flug'; e.tot = true; e.t = 0; e.v.copy(dir).setY(Math.max(dir.y, 2.6)); } else this.platt(e); return true;
    }
    if (dir && !gross && wie !== 'licht' && e.z !== 'hand') { const k = wie === 'bolzen' ? .35 : 1; if (dir.length() * k > 2.4) { e.z = 'flug'; e.t = 0; e.v.copy(dir).multiplyScalar(k * .75).setY(Math.max(1.8, dir.y * k)); } else e.cd = .35; } else if (gross && wie !== 'licht') { e.cd = Math.max(e.cd, wie === 'oben' ? .7 : .3); e.neig = .22; }
    return true;
  }
  platt(e) { e.z = 'platt'; e.t = 0; e.p.y = hoehe(e.p.x, e.p.z); this.s.ton.matsch(e.p, e.A.masse * e.gr); this.s.fx.fladen(e.p.x, e.p.z, this.r(e) * 1.9, e.trocken > .7 ? [.5, .42, .32] : e.A.rgb[0]); }
  flug(e, dt) {
    e.v.y -= 12 * dt; e.p.addScaledVector(e.v, dt); e.ry += dt * 7; const s = this.s;
    for (const o of this.l) if (o !== e && o.z !== 'platt' && o.z !== 'weg' && o.z !== 'flug' && o.z !== 'hand' && !(e.traf?.has(o)) && e.v.lengthSq() > 9 && o.p.distanceTo(e.p) < this.r(e) + this.r(o) + .12) { (e.traf ??= new Set()).add(o); const w = e.wurf ? 4 : 2; this.treffer(o, w, 'wurf', e.v.clone().multiplyScalar(.6)); s.ton.stoss(e.p); s.fx.wort(3, this.mitte(e)); if (!e.tot) { this.treffer(e, e.wurf ? 3 : 1, 'wurf', null); if (e.z !== 'flug') return; } }
    const h = hoehe(e.p.x, e.p.z); if (Math.hypot(e.p.x, e.p.z) > FELD + .3) { if (e.p.y < -6) { if (!e.tot) s.beute(e, 'rand', V(e.p.x * .95, .4, e.p.z * .95)); e.z = 'weg'; } return; }
    if (e.p.y <= h) { e.p.y = h; const k = Math.hypot(e.v.x, e.v.z) - e.v.y; if (e.tot) this.platt(e); else if (e.wurf || k > 8) this.treffer(e, e.wurf ? 3 : 1, 'oben', null); if (e.z === 'flug') { e.z = 'lauf'; e.cd = .5; e.wurf = false; e.traf = null; s.ton.stoss(e.p, .5); } }
  }
  update(dt, tick, n) {
    const s = this.s, L = this.l;
    for (const e of L) {
      const A = e.A; e.t += dt; e.blitz = Math.max(0, e.blitz - dt * 7); e.cd = Math.max(0, e.cd - dt); e.neig *= Math.exp(-dt * 5); if (e.licht) e.licht = false; else e.trocken = Math.max(0, e.trocken - dt * .09); const lang = 1 - .62 * e.trocken;
      if ((e.ton -= dt) < 0) { e.ton = 4 + Math.random() * 7; if (e.z === 'lauf' || e.z === 'pustet') s.ton.murren(e.p, e.art, e.gr); }
      if (e.z === 'steigt') { const k = clamp(e.t / 1.3), T = Math.hypot(e.p.x, e.p.z) || 1, r = mix(FELD + .75, FELD - .7, clamp((k - .55) / .45)); e.p.x *= r / T; e.p.z *= r / T; e.p.y = mix(-1.25 - A.h * .5, hoehe(e.p.x / r * (FELD - 1), e.p.z / r * (FELD - 1)) + .1, clamp(k / .7)); if (k >= 1) { e.z = 'lauf'; e.p.y = hoehe(e.p.x, e.p.z); } }
      else if (e.z === 'lauf') {
        const R = Math.hypot(e.p.x, e.p.z), w = this.r(e); richtung(e.p.x, e.p.z, D); let x = D.x, z = D.z; const sx = -D.z, sz = D.x, sl = Math.sin(e.t * .7 + e.rnd * 9) * .25 + e.spur * .2 * clamp((R - 4) / 6); x += sx * sl; z += sz * sl;
        for (const o of L) if (o !== e && o.z !== 'platt' && o.z !== 'flug') { const dx = e.p.x - o.p.x, dz = e.p.z - o.p.z, d = Math.hypot(dx, dz), g = w + this.r(o); if (d < g && d > .001) { const f = (g - d) / g * 1.7 * clamp(o.A.masse / A.masse, .15, 1.6); x += dx / d * f; z += dz / d * f; } }
        for (const t of s.tuerme) { const dx = e.p.x - t.x, dz = e.p.z - t.z, d = Math.hypot(dx, dz); if (d < 1.55 + w) { x += dx / d * 1.6; z += dz / d * 1.6; } }
        const l = Math.hypot(x, z) || 1; x /= l; z /= l; e.ry += winkel(Math.atan2(x, z) - e.ry) * (1 - Math.exp(-dt * 5)); const F = s.zaunVor(e.p.x + x * (w + .25), e.p.z + z * (w + .25), w * .5);
        if (F) { e.z = 'kaut'; e.F = F; e.t = 0; } else if (R < 1.55 + w) { e.z = 'pustet'; e.t = .2; } else if (e.cd <= 0) { const v = A.v * e.tv * lang * (e.tempo || 1); e.p.x += x * v * dt; e.p.z += z * v * dt; e.phase += v * dt / (A.schritt * e.gr) * 8; e.p.y = hoehe(e.p.x, e.p.z); }
        if (A.haut && s.modus === 'boden' && !s.ko) { const d = Math.hypot(s.kopf.x - e.p.x, s.kopf.z - e.p.z); if (d < A.haut + w * .5 && e.cd <= 0) { e.z = 'haut'; e.t = 0; } }
      } else if (e.z === 'haut') { const a = Math.atan2(s.kopf.x - e.p.x, s.kopf.z - e.p.z); if (e.t < .5) e.ry += winkel(a - e.ry) * (1 - Math.exp(-dt * 8)); if (e.t > .62 && !e.hat) { e.hat = true; if (s.modus === 'boden' && Math.hypot(s.kopf.x - e.p.x, s.kopf.z - e.p.z) < A.haut + this.r(e) * .6 + .35) s.getroffen(e); } if (e.t > 1.5) { e.z = 'lauf'; e.cd = .1; e.hat = false; if (Math.hypot(s.kopf.x - e.p.x, s.kopf.z - e.p.z) < 2.4) e.cd = .8; } }
      else if (e.z === 'kaut') { if (e.t > .7) { e.t = 0; s.kauen(e.F, A.kau * lang); s.ton.knabber(e.p); } if (e.F.hp <= 0) { e.z = 'lauf'; e.F = null; } }
      else if (e.z === 'pustet') { e.ry += winkel(Math.atan2(-e.p.x, -e.p.z) - e.ry) * .2; if (e.t > A.takt / lang) { e.t = 0; s.pusten(e); } if (Math.hypot(e.p.x, e.p.z) > 2.2 + this.r(e)) e.z = 'lauf'; }
      else if (e.z === 'flug') this.flug(e, dt);
      else if (e.z === 'platt' && e.t > 2.2) e.z = 'weg';
      if (tick || e.z === 'flug' || e.z === 'hand') { e.sp.copy(e.p); e.sry = e.ry; }
      if (tick) { const f = Math.floor(e.t * 12); e.pose = e.z === 'lauf' ? Math.floor(e.phase) % 8 : e.z === 'platt' ? 12 + Math.min(2, f) : e.z === 'steigt' || e.z === 'flug' || e.z === 'hand' ? 15 + (n >> 1) % 2 : e.z === 'haut' ? (e.t < .5 ? 10 : 9 + (f > 9)) : 8 + (n >> 1) % 4; e.sq = e.z === 'platt' && e.t > 1.7 ? clamp((2.2 - e.t) * 2) : 1; if (e.z === 'haut') e.neig = e.t < .5 ? -.25 : e.t < .8 ? .45 : 0; }
    }
    this.l = L.filter(e => e.z !== 'weg');
  }
  draw(kopf, massstab) {
    for (const k in this.I) this.I[k].count = 0;
    for (const e of this.l) { const fern = e.sp.distanceTo(kopf) / massstab > 8.5 * this.s.sparen ? '_fern' : '', I = this.I[`${e.art}_${e.pose}${fern}`]; if (I.count >= e.A.max) continue; const i = I.count++, hin = e.z === 'flug' || e.z === 'hand' ? e.dreh || 0 : 0; q.setFromEuler(eu.set(e.neig + hin, e.sry, 0)); const g = e.gr * e.sq; m4.compose(tp.copy(e.sp).setY(e.sp.y - .02), q, sc.set(g, g, g)); I.setMatrixAt(i, m4); I.setColorAt(i, e.farbe); I.geometry.attributes.iFx.setXYZW(i, e.trocken, e.blitz * .8, 0, e.rnd); }
    for (const k in this.I) { const I = this.I[k]; I.visible = I.count > 0; if (I.visible) { I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; I.geometry.attributes.iFx.needsUpdate = true; } }
  }
}
