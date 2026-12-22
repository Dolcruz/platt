// Türme, Zäune und alles, was fliegt. Türme schießen von allein; sitzt man drin, steuert die eigene Hand.
import * as THREE from 'three';
import { META, N } from './netze.js';
import { FELD, LAMPEN, stoff, U } from './stoff.js';
import { BAEUME, hoehe, wegfeld } from './gelaende.js';
import { netz } from './welt.js';
import { clamp, mix, strecke, V, winkel } from './hilfe.js';
export const TYPEN = {
  armbrust: { name: 'Armbrustturm', preis: 60, aus: [65, 120], weit: [11.5, 12.5, 14], takt: [2.5, 2, 1.55], dmg: [1.6, 1.9, 2.3], text: 'Trifft genau. Bolzen gehen beim Selberschießen durch.' },
  katapult: { name: 'Löffelkatapult', preis: 90, aus: [90, 150], weit: [15, 16, 17], takt: [6.4, 5.4, 4.6], dmg: [2.8, 3.8, 4.8], rad: [2, 2.4, 2.8], text: 'Knetklumpen gegen ganze Gruppen.' },
  leuchtturm: { name: 'Leuchtturm', preis: 75, aus: [70, 120], weit: [12, 13.5, 15], cos: [.985, .976, .964], trocken: [.26, .36, .5], text: 'Licht trocknet Knete aus: langsam und brüchig.' }
};
export const ZAUN = { preis: 4, hp: 9 };
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), s1 = V(1, 1, 1), a = V(), b = V(), G1 = 12;
export const turmwert = t => TYPEN[t.typ].preis + TYPEN[t.typ].aus.slice(0, t.stufe - 1).reduce((x, y) => x + y, 0);
export class Bauten {
  constructor(scene, spiel) {
    this.scene = scene; this.s = spiel; this.t = []; this.z = []; this.g = []; this.steck = []; const M = stoff(); this.Z = [0, 1].map(v => { const I = new THREE.InstancedMesh(N['zaun' + v], M, 90); I.frustumCulled = false; I.count = 0; I.visible = false; I.layers.enable(1); scene.add(I); return I; });
    this.B = [1, 2, 3].map(l => this.inst('bolzen' + l, 40)); this.K = this.inst('klumpen', 24, stoff({ sc: 2 }));
    this.licht = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;uniform float k;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.6),t=u.y;gl_FragColor=vec4(vec3(1.,.72,.34)*f*k*(1.-t)*(1.-t)*smoothstep(0.,.03,t),1.);\n#include <colorspace_fragment>\n}' });
    const kg = new THREE.CylinderGeometry(1, .02, 1, 28, 1, true); { const u = kg.attributes.uv; const p = kg.attributes.position; for (let i = 0; i < u.count; i++) u.setY(i, p.getY(i) + .5); } kg.translate(0, .5, 0).rotateX(Math.PI / 2); this.kegel = kg;
  }
  inst(k, n, mat = stoff()) { const I = new THREE.InstancedMesh(N[k], mat, n); I.frustumCulled = false; I.count = 0; I.visible = false; I.layers.enable(1); this.scene.add(I); return I; }
  wege() { wegfeld(this.t, this.z); this.s.tuerme = this.t; }
  // Türme
  frei(x, z) { const r = Math.hypot(x, z); return r > 4.6 && r < FELD - 2.6 && this.t.every(t => Math.hypot(t.x - x, t.z - z) > 3.7) && BAEUME.every(b => Math.hypot(b.x - x, b.z - z) > 2.3) && this.z.every(f => Math.hypot(f.x - x, f.z - z) > 2.2); }
  baue(typ, x, z, stufe = 1) {
    const g = new THREE.Group(), t = { typ, T: TYPEN[typ], stufe, x, z, y: hoehe(x, z) - .05, g, yaw: Math.atan2(x, z), pitch: 0, sy: Math.atan2(x, z), sp: 0, lade: 1, feuer: 0, besetzt: false, pop: 0, arm: 0, fern: null, hand: false, spann: 0, ziel: null };
    g.position.set(x, t.y, z); t.fuss = netz(N[typ + '1_fuss']); t.fuss.rotation.y = t.yaw; t.laf = netz(N[typ + '1_lafette']); t.waf = netz(N[typ + (typ === 'armbrust' ? '1_waffe1' : '1_waffe')]); t.waf.rotation.order = 'YXZ'; g.add(t.fuss, t.laf, t.waf);
    if (typ === 'leuchtturm') { t.strahl = new THREE.Mesh(this.kegel, this.licht.clone()); t.strahl.frustumCulled = false; t.strahl.rotation.order = 'YXZ'; g.add(t.strahl); } if (typ === 'katapult') { t.last = netz(N.klumpen, stoff({ sc: 2 })); t.last.scale.setScalar(.8); t.waf.add(t.last); }
    this.scene.add(g); this.t.push(t); this.netze(t, false); this.wege(); return t;
  }
  netze(t, fern) { const k = t.typ + t.stufe, f = fern ? '_fern' : ''; t.fern = fern; t.meta = META[k]; t.fuss.geometry = N[k + '_fuss' + f]; t.laf.geometry = N[k + '_lafette' + f]; t.waf.geometry = N[k + (t.typ === 'armbrust' ? '_waffe' + (t.lade >= 1 ? 1 : 0) : '_waffe') + f]; t.wz = t.typ === 'armbrust' ? t.lade >= 1 : 0; }
  ausbau(t) { t.stufe++; t.pop = 0; this.netze(t, t.fern); }
  weg(t) { this.scene.remove(t.g); this.t = this.t.filter(o => o !== t); this.wege(); }
  leer() { for (const t of [...this.t]) this.scene.remove(t.g); this.t = []; this.z = []; this.g = []; this.steck = []; this.zaunBild(); this.wege(); }
  // Zäune
  zaunFrei(x, z) { const r = Math.hypot(x, z); return r > 2.7 && r < FELD - .8 && this.t.every(t => Math.hypot(t.x - x, t.z - z) > 2.1) && this.z.every(f => Math.hypot(f.x - x, f.z - z) > .95); }
  zaun(x, z, ry, hp = ZAUN.hp) { this.z.push({ x, z, ry, hp, v: this.z.length % 2, pop: 0, w: 0 }); this.zneu = true; }
  zaunVor(x, z, r) { for (const f of this.z) { const c = Math.cos(f.ry), s = Math.sin(f.ry), dx = x - f.x, dz = z - f.z, u = dx * c - dz * s, w = dx * s + dz * c; if (Math.abs(u) < 1.02 + r && Math.abs(w) < .2 + r * .5) return f; } return null; }
  schadeZaun(f, n) { f.hp -= n; f.w = 1; if (f.hp <= 0) { this.z = this.z.filter(o => o !== f); this.zneu = true; this.s.fx.spritzer(a.set(f.x, hoehe(f.x, f.z) + .5, f.z), 14, [.7, .45, .25], 2.6, .07); this.s.ton.holzbruch(a); this.wege(); } }
  zaunBild() { const n = [0, 0]; for (const f of this.z) { if (n[f.v] >= 90) continue; const k = f.pop < 1 ? [.4, 1.15, .92, 1][Math.min(3, f.pop * 4 | 0)] : 1; m4.compose(a.set(f.x, hoehe(f.x, f.z), f.z), q.setFromEuler(e.set(f.w * .16 * Math.sin(f.w * 25), f.ry, (1 - f.hp / ZAUN.hp) * .16)), b.set(1, k, 1)); this.Z[f.v].setMatrixAt(n[f.v]++, m4); } this.Z.forEach((I, i) => { I.count = n[i]; I.visible = n[i] > 0; I.instanceMatrix.needsUpdate = true; }); }

  dreh(t, o = V()) { const [, y, z] = t.meta.dreh; return o.set(t.x + Math.sin(t.yaw) * z, t.y + y - (t.tief || 0), t.z + Math.cos(t.yaw) * z); }
  // Wurfgeschwindigkeit für einen Zielpunkt bei fester Flugzeit
  wurf(p, x, y, z, T, v = V()) { return v.set((x - p.x) / T, (y - p.y) / T + G1 * T / 2, (z - p.z) / T); }
  schuss(t, selbst, kraft = 1) {
    const T = t.T, i = t.stufe - 1, p = this.dreh(t, V()), s = this.s; t.lade = 0; t.zuletzt = selbst;
    if (t.typ === 'armbrust') { const n = [1, 2, 3][i]; for (let k = 0; k < n; k++) { const w = (k - (n - 1) / 2) * (selbst ? .035 : .05), d = V(Math.sin(t.yaw + w) * Math.cos(t.pitch), Math.sin(t.pitch), Math.cos(t.yaw + w) * Math.cos(t.pitch)); this.g.push({ typ: 'bolzen', L: t.stufe, p: p.clone().addScaledVector(d, .5), v: d.multiplyScalar(selbst ? 40 : 31), dmg: T.dmg[i] * (selbst ? 2.3 * mix(.5, 1, kraft) : 1) / (n > 1 ? 1.35 : 1), durch: selbst ? 2 + i : 0, hat: new Set(), t: 0, selbst }); } s.ton.sehne(p, t.stufe); }
    else { const n = i > 1 ? 3 : 1; for (let k = 0; k < n; k++) { const v = t.wv.clone(), w = (k - (n - 1) / 2) * .16, c = Math.cos(w), z = Math.sin(w); v.set(v.x * c + v.z * z, v.y * (1 + .02 * k), v.z * c - v.x * z); this.g.push({ typ: 'klumpen', p: this.kelle(t), v, dmg: T.dmg[i] * (selbst ? 2 : 1) / (n > 1 ? 1.7 : 1), rad: T.rad[i] * (selbst ? 1.15 : 1), t: 0, selbst, r: k }); } t.arm = 1; s.ton.schleuder(p); }
  }
  kelle(t, winkelX = .1) { const p = this.dreh(t, V()), y = t.meta.kelle; return p.add(V(Math.sin(t.yaw) * Math.sin(winkelX) * y, Math.cos(winkelX) * y, Math.cos(t.yaw) * Math.sin(winkelX) * y)); }
  boom(o) { const s = this.s, p = o.p.clone(); p.y = hoehe(p.x, p.z); s.fx.spritzer(p.clone().setY(p.y + .2), 22, [[.45, .26, .15], [.72, .46, .24]], 4.6, .09, 1.2); s.fx.fladen(p.x, p.z, o.rad * .55, [.42, .25, .14]); s.ton.einschlag(p); let n = 0; for (const w of s.wesen.l) { if (w.z === 'platt' || w.z === 'hand') continue; const d = Math.hypot(w.p.x - p.x, w.p.z - p.z) - s.wesen.r(w) * .6; if (d > o.rad) continue; const k = 1 - .5 * clamp(d / o.rad), v = V(w.p.x - p.x, 0, w.p.z - p.z).normalize().multiplyScalar(5.5 * k); v.y = 4.5 * k; s.wesen.treffer(w, o.dmg * k, 'klumpen', v); n++; } if (n > 2) s.fx.wort(1, p.clone().setY(p.y + 1.6), 1.2); if (n && o.selbst) s.puls(.5, 60); }

  ziel(t) { let best = null, bs = 1e9; const w = t.T.weit[t.stufe - 1]; for (const o of this.s.wesen.l) { if (o.z === 'platt' || o.z === 'hand' || o.z === 'flug' || (o.z === 'steigt' && o.t < .8)) continue; const d = Math.hypot(o.p.x - t.x, o.p.z - t.z); if (d > w || (t.typ === 'katapult' && d < 3.6)) continue; let sc = Math.hypot(o.p.x, o.p.z); if (t.typ === 'katapult') for (const p of this.s.wesen.l) if (p !== o && p.p.distanceTo(o.p) < 2.2) sc -= 2.5; if (t.typ === 'leuchtturm') sc += o.trocken * 7 - o.hp * .15; if (o === t.ziel) sc -= 1.5; if (sc < bs) { bs = sc; best = o; } } return best; }
  update(dt, tick, n, nacht) {
    const s = this.s; let lampen = [];
    for (const t of this.t) {
      const T = t.T, i = t.stufe - 1; t.feuer = Math.max(0, t.feuer - dt); const tempo = t.feuer > 0 ? 1.7 : 1; t.lade = Math.min(1, t.lade + dt * tempo * (t.besetzt ? 3 : 1) / (T.takt?.[i] || 1)); t.arm = Math.max(0, t.arm - dt * 2.2); if (t.pop < 1) t.pop = Math.min(1, t.pop + dt * 2.6);
      if (!t.besetzt) {
        const o = t.ziel = this.ziel(t), p = this.dreh(t, a);
        if (o) {
          const m = s.wesen.mitte(o, b), sp = o.z === 'lauf' ? o.A.v * o.tv * (1 - .62 * o.trocken) * (o.tempo || 1) : 0, d = m.distanceTo(p), fl = t.typ === 'armbrust' ? d / 31 : t.typ === 'katapult' ? 1.35 : 0; m.x += Math.sin(o.ry) * sp * fl; m.z += Math.cos(o.ry) * sp * fl; const yw = Math.atan2(m.x - t.x, m.z - t.z), dy = winkel(yw - t.yaw), v = dt * (t.typ === 'leuchtturm' ? 1.8 : 3.4) * tempo; t.yaw += clamp(dy, -v, v); this.dreh(t, p);
          if (t.typ !== 'katapult') { const h = Math.hypot(m.x - p.x, m.z - p.z), pw = Math.atan2(m.y + (t.typ === 'armbrust' ? 2 * fl * fl : 0) - p.y, h); t.pitch += clamp(pw - t.pitch, -v, v); }
          if (Math.abs(dy) < .06 && t.lade >= 1 && t.typ === 'armbrust') this.schuss(t, false); if (Math.abs(dy) < .08 && t.lade >= 1 && t.typ === 'katapult') { t.wv = this.wurf(this.kelle(t), m.x, hoehe(m.x, m.z), m.z, 1.35); this.schuss(t, false); }
        } else if (t.typ === 'leuchtturm' && nacht) { t.yaw += dt * .3; t.pitch += (-.32 - t.pitch) * dt; }
      }
      if (t.typ === 'leuchtturm') { const an = nacht && (t.besetzt || t.ziel || true), eng = t.besetzt && t.spann > .5, co = eng ? mix(T.cos[i], 1, .45) : T.cos[i], w = T.weit[i] * (t.besetzt ? 1.35 : 1), p = this.dreh(t, V()), d = V(Math.sin(t.yaw) * Math.cos(t.pitch), Math.sin(t.pitch), Math.cos(t.yaw) * Math.cos(t.pitch)), kr = (t.besetzt ? (eng ? 4 : 2.4) : 1) * tempo; t.strahl.visible = an; if (an) lampen.push({ p, d, co, w, kr, t }); if (an) for (const o of s.wesen.l) { if (o.z === 'platt') continue; const m = s.wesen.mitte(o, a).sub(p), l = m.length(); if (l > w + 1 || m.dot(d) / l < co - s.wesen.r(o) * .35 / l * .5 - .004) continue; o.licht = true; o.trocken = Math.min(1, o.trocken + dt * T.trocken[i] * kr / Math.sqrt(o.A.masse)); if (o.trocken > .97 && (t.besetzt || i > 1)) { o.glut = (o.glut || 0) + dt * (t.besetzt ? 1.9 : .7); if (o.glut > .5) { o.glut = 0; s.wesen.treffer(o, .55 + i * .2, 'licht'); s.fx.spritzer(s.wesen.mitte(o, V()), 2, [.6, .5, .38], 1.4, .04); } } } }
      if (t.typ === 'leuchtturm') { t.tief = (t.tief || 0) + ((t.besetzt ? .5 : 0) - (t.tief || 0)) * Math.min(1, dt * 8); t.waf.scale.setScalar(1 - .5 * t.tief); t.laf.position.y = -t.tief; } // Lampe weicht dem Blick aus
      // Bild nur zwölfmal je Sekunde weiterstellen, außer man sitzt selbst drin
      if (tick || t.besetzt) { const fern = V(t.x, t.y + 2, t.z).distanceTo(s.kopf) / s.massstab > 15 * s.sparen; if (fern !== t.fern || (t.typ === 'armbrust' && t.wz !== t.lade >= 1)) this.netze(t, fern); const [, y, z] = t.meta.dreh; t.laf.rotation.y = t.yaw; t.waf.position.set(Math.sin(t.yaw) * z, y - (t.tief || 0), Math.cos(t.yaw) * z); if (t.typ === 'katapult') { const ruhe = -1.15 * clamp(t.lade * 1.4 - .3), zug = t.besetzt ? -.25 - 1.05 * t.spann : ruhe; t.waf.rotation.set(t.arm > .55 ? .5 : t.arm > .1 ? .2 : zug, t.yaw, 0); t.last.visible = t.lade > .55 && t.arm <= .1; t.last.position.set(0, t.meta.kelle, .1); } else t.waf.rotation.set(-t.pitch, t.yaw, 0); if (t.strahl) { t.strahl.position.copy(t.waf.position); t.strahl.rotation.copy(t.waf.rotation); const L = lampen.at(-1); if (L?.t === t) { const r = Math.tan(Math.acos(L.co)) * L.w; t.strahl.scale.set(r, r, L.w); t.strahl.material.uniforms.k.value = .16 * Math.min(2, L.kr); } } const k = t.pop < 1 ? [.35, 1.2, .88, 1.06, 1][Math.min(4, t.pop * 5 | 0)] : 1; t.g.scale.set(2 - k > 1.6 ? 1.3 : 2 - k, k, 2 - k > 1.6 ? 1.3 : 2 - k); }
    }
    lampen.sort((x, y) => (y.t.besetzt - x.t.besetzt) || x.p.distanceTo(s.kopf) - y.p.distanceTo(s.kopf)); U.uLampen.value = Math.min(LAMPEN, lampen.length); lampen.slice(0, LAMPEN).forEach((l, i) => { U.uLampP.value[i].set(l.p.x, l.p.y, l.p.z, l.t.besetzt ? 5 : 2.6 * Math.min(1.8, l.kr)); U.uLampD.value[i].set(l.d.x, l.d.y, l.d.z, l.co); });
    this.fliegt(dt); if (this.zneu || tick) { let an = this.zneu; for (const f of this.z) { if (f.pop < 1) { f.pop = Math.min(1, f.pop + (tick ? 1 / 12 * 2.4 : 0)); an = true; } if (f.w > 0) { f.w = Math.max(0, f.w - 1 / 8); an = true; } } if (an) this.zaunBild(); this.zneu = false; }
  }
  fliegt(dt) {
    const s = this.s, W = s.wesen; this.g = this.g.filter(o => {
      o.t += dt; const alt = o.p.clone(); o.v.y -= (o.typ === 'bolzen' ? 4 : G1) * dt; o.p.addScaledVector(o.v, dt); if (o.t > 6) return false; const h = hoehe(o.p.x, o.p.z);
      if (o.typ === 'bolzen') { for (const w of W.l) { if (w.z === 'platt' || w.z === 'hand' || o.hat.has(w)) continue; const m = W.mitte(w, a), r = Math.max(W.r(w), W.h(w) * .42) + (o.selbst ? .16 : .1); if (strecke(m, alt, o.p) > r) continue; o.hat.add(w); W.treffer(w, o.dmg, 'bolzen', b.copy(o.v).setY(0).normalize().multiplyScalar(5.5).clone()); s.ton.pfeil(m); if (o.selbst) s.puls(.35, 30); if (o.durch-- <= 0) return false; } if (o.p.y < h + .05) { if (Math.hypot(o.p.x, o.p.z) < FELD) { this.steck.push({ p: o.p.clone().addScaledVector(o.v, -.008), v: o.v.clone(), L: o.L, t: 0 }); if (this.steck.length > 24) this.steck.shift(); } return false; } return true; }
      for (const w of W.l) if (w.z !== 'platt' && o.v.y < 0 && W.mitte(w, a).distanceTo(o.p) < W.r(w) + .3) { this.boom(o); return false; } if (o.p.y < h + .1) { this.boom(o); return false; } return true;
    });
    this.steck = this.steck.filter(o => (o.t += dt) < 4); const c = [0, 0, 0]; let k = 0; const setz = o => { const I = this.B[o.L - 1]; if (c[o.L - 1] >= 40) return; m4.compose(o.p, q.setFromUnitVectors(a.set(0, 0, 1), b.copy(o.v).normalize()), s1); I.setMatrixAt(c[o.L - 1]++, m4); };
    for (const o of this.g) if (o.typ === 'bolzen') setz(o); else if (k < 24) { m4.compose(o.p, q.setFromEuler(e.set(o.t * 9, o.r, 0)), b.setScalar(1 + .12 * Math.sin(Math.floor(o.t * 12) * 2))); this.K.setMatrixAt(k++, m4); } this.steck.forEach(setz);
    this.B.forEach((I, i) => { I.count = c[i]; I.visible = c[i] > 0; I.instanceMatrix.needsUpdate = true; }); this.K.count = k; this.K.visible = k > 0; this.K.instanceMatrix.needsUpdate = true;
  }
}
