// Zwei Hände, egal ob Controller in der Brille oder Maus und Tastatur. Alles steht einmal im Raum (l...) und einmal in der Welt bereit.
import * as THREE from 'three';
import { clamp, V } from './hilfe.js';
const hand = s => ({ s, da: false, lp: V(), lq: new THREE.Quaternion(), lo: V(), ld: V(0, 0, -1), p: V(), q: new THREE.Quaternion(), o: V(), d: V(0, 0, -1), v: V(), alt: null, T: false, Td: false, Tu: false, G: false, Gd: false, Gu: false, A: false, Ad: false, B: false, Bd: false, S: false, Sd: false, sx: 0, sy: 0, puls() { } });
const X = V(1, 0, 0), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler(0, 0, 0, 'YXZ');
export class Steuerung {
  h = [hand('l'), hand('r')]; kopf = V(0, 1.65, 0); lk = V(0, 1.65, 0); blick = V(0, 0, -1); xr = false; maus = { x: 0, y: 0, dx: 0, dy: 0, l: false, r: false, rad: 0 }; tasten = new Set(); schau = { y: 0, p: -.12 }; schwung = 9; wahl = null; bot = null;
  constructor(canvas, rig, cam) {
    this.rig = rig; this.cam = cam; this.canvas = canvas; const m = this.maus; const fest = () => document.pointerLockElement === canvas; this.fest = fest;
    canvas.addEventListener('pointerdown', e => { if (!this.aktiv) return; if (!fest() && this.aktiv && e.pointerType === 'mouse') { try { canvas.requestPointerLock?.()?.catch?.(() => { }); } catch { } } if (!fest()) { m.x = e.clientX / innerWidth * 2 - 1; m.y = 1 - e.clientY / innerHeight * 2; } e.button === 2 ? m.r = m.rk = true : m.l = m.lk = true; });
    addEventListener('pointerup', e => { e.button === 2 ? m.r = false : m.l = false; }); addEventListener('pointercancel', () => { m.l = m.r = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('pointermove', e => { if (fest()) { if (Math.abs(e.movementX) + Math.abs(e.movementY) < 260) { m.dx += e.movementX; m.dy += e.movementY; } } else { m.x = e.clientX / innerWidth * 2 - 1; m.y = 1 - e.clientY / innerHeight * 2; } });
    canvas.addEventListener('wheel', e => { e.preventDefault(); m.rad += Math.sign(e.deltaY); }, { passive: false });
    addEventListener('keydown', e => { if (!this.aktiv || e.ctrlKey || e.metaKey) return; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat && /^Digit[1-9]$/.test(e.code)) this.wahl = +e.code[5] - 1; this.tasten.add(e.code); }); addEventListener('keyup', e => this.tasten.delete(e.code)); addEventListener('blur', () => { this.tasten.clear(); m.l = m.r = false; });
  }
  update(dt, frame, space, modus) {
    const H = this.h, neu = H.map(() => ({ T: false, G: false, A: false, B: false, S: false })); this.xr = !!frame; for (const h of H) h.da = false;
    if (frame) {
      const vp = frame.getViewerPose(space); if (vp) { const p = vp.transform.position, o = vp.transform.orientation; this.lk.set(p.x, p.y, p.z); this.lb = (this.lb || V()).set(0, 0, -1).applyQuaternion(q0.set(o.x, o.y, o.z, o.w)); }
      for (const s of frame.session.inputSources) {
        const j = s.handedness === 'left' ? 0 : s.handedness === 'right' ? 1 : -1, i = j < 0 ? j : this.links ? 1 - j : j; if (i < 0 || s.hand) continue; const h = H[i], g = s.gripSpace && frame.getPose(s.gripSpace, space), r = frame.getPose(s.targetRaySpace, space); if (!g || !r) continue; h.da = true;
        const a = g.transform.position, b = g.transform.orientation, c = r.transform.position, d = r.transform.orientation; h.lp.set(a.x, a.y, a.z); h.lq.set(b.x, b.y, b.z, b.w); h.lo.set(c.x, c.y, c.z); h.ld.set(0, 0, -1).applyQuaternion(q0.set(d.x, d.y, d.z, d.w));
        const P = s.gamepad, B = P?.buttons || [], on = (k, t, w) => (B[k]?.value ?? 0) > (w ? t * .6 : t), n = neu[i]; n.T = on(0, .5, h.T); n.G = on(1, .5, h.G); n.S = !!B[3]?.pressed; n.A = !!B[4]?.pressed; n.B = !!B[5]?.pressed; const x = P?.axes || [], ax = x.length > 2 ? 2 : 0, dead = v => Math.abs(v) < .18 ? 0 : (Math.abs(v) - .18) / .82 * Math.sign(v); h.sx = dead(x[ax] || 0); h.sy = dead(x[ax + 1] || 0);
        const act = P?.hapticActuators?.[0]; h.puls = (v, ms) => { try { act?.pulse?.(clamp(v), ms)?.catch?.(() => { }); } catch { } };
      }
    } else this.tisch(dt, neu, modus);
    this.bot?.(this, neu, dt);
    const R = this.rig; R.updateMatrixWorld(true); const s = R.scale.x; R.getWorldQuaternion(q1); this.kopf.copy(this.lk).applyMatrix4(R.matrixWorld); this.blick.copy(this.lb || V(0, 0, -1)).applyQuaternion(q1);
    H.forEach((h, i) => { const n = neu[i]; for (const k of ['T', 'G', 'A', 'B', 'S']) { h[k + 'd'] = n[k] && !h[k]; h[k + 'u'] = !n[k] && h[k]; h[k] = n[k]; } if (h.da) { h.alt ??= h.lp.clone(); if (dt > 1e-4) h.v.lerp(V().subVectors(h.lp, h.alt).divideScalar(dt).applyQuaternion(q1).multiplyScalar(s), .5); h.alt.copy(h.lp); } h.p.copy(h.lp).applyMatrix4(R.matrixWorld); h.q.copy(q1).multiply(h.lq); h.o.copy(h.lo).applyMatrix4(R.matrixWorld); h.d.copy(h.ld).applyQuaternion(q1).normalize(); });
  }
  tisch(dt, neu, modus) { // Maus und Tastatur spielen beide Hände
    const [l, r] = this.h, m = this.maus, K = this.tasten, S = this.schau, C = this.cam, on = (...k) => k.some(x => K.has(x)) ? 1 : 0; l.da = r.da = true; l.sx = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'); l.sy = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'); r.sx = 0; r.sy = on('KeyQ') || (m.rad ? Math.sign(m.rad) : 0); m.rad = 0;
    if (modus === 'vogel') { if (this.fest()) { m.x = clamp(m.x + m.dx * .0016, -1, 1); m.y = clamp(m.y - m.dy * .0028, -1, 1); } S.p += (-.62 - S.p) * (1 - Math.exp(-dt * 6)); S.y *= Math.exp(-dt * 6); }
    else { if (this.fest()) { S.y -= m.dx * .0024; S.p = clamp(S.p - m.dy * .0024, -1.35, 1.2); m.x = m.y = 0; } else if (this.aktiv) { const e = (v, a) => Math.abs(v) < a ? 0 : (Math.abs(v) - a) / (1 - a) * Math.sign(v); S.y -= e(m.x, .35) * dt * 2.4; S.p = clamp(S.p + e(m.y, .55) * dt * 1.2, -1.2, 1.1); } }
    m.dx = m.dy = 0; C.rotation.set(S.p, S.y, 0, 'YXZ'); C.position.set(0, 1.65, 0); C.updateMatrix(); this.lk.copy(C.position); this.lb = V(0, 0, -1).applyQuaternion(C.quaternion);
    const f = Math.tan(C.fov * Math.PI / 360), d = V(m.x * f * C.aspect, m.y * f, -1).normalize().applyQuaternion(C.quaternion); r.lo.copy(C.position); r.ld.copy(d); l.lo.copy(C.position); l.ld.copy(d);
    // Schwung: ausholen, zuschlagen, zurück
    this.schwung += dt; const t = this.schwung, k = (a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, aus = k(0, .13) - k(.13, .2), hau = k(.13, .24) - k(.34, .6), p = V(.4 - .26 * hau, -.42 + .32 * aus - .02 * hau, -.44 + .08 * aus - .32 * hau); r.lp.copy(p).applyQuaternion(C.quaternion).add(C.position); r.lq.copy(C.quaternion).multiply(q0.setFromAxisAngle(X, Math.PI / 2 - .35 + aus * .9 - hau * 1.35)); l.lp.set(-.3, -.36, -.5).applyQuaternion(C.quaternion).add(C.position); l.lq.copy(C.quaternion).multiply(q0.setFromEuler(e0.set(Math.PI / 2 - .5, -.3, 0)));
    Object.assign(neu[1], { T: m.l || m.lk, G: m.r || m.rk || !!on('KeyR'), A: !!on('Space'), B: !!on('KeyE') }); m.lk = m.rk = false; neu[0].G = !!on('KeyF'); neu[0].S = !!on('KeyH');
  }
}
