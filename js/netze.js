// Lädt die vorab gekneteten Modelle und Stoffbilder
import * as THREE from 'three';
export const N = {}, META = {};
export async function ladeNetze(tick = () => { }) {
  const bin = f => fetch(f).then(r => { if (!r.ok) throw new Error('Modelle fehlen (' + r.status + ')'); return r.arrayBuffer(); }), [j, ...B] = await Promise.all([fetch('modelle/alles.json').then(r => r.json()), ...['alles', 'ensemble', 'drei', 'titel'].map(k => bin(`modelle/${k}.bin`))]); tick(.4); Object.assign(META, j.meta);
  for (const [k, h] of Object.entries(j.netze)) {
    let o = h.o; const b = B[h.d], n = h.v, take = (T, c) => { const a = new T(b, o, c); o += a.byteLength; return a; }, un = (q, s, [lo, hi]) => { const f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = lo[i % s] + q[i] / 65535 * (hi[i % s] - lo[i % s]); return f; };
    const p = un(take(Uint16Array, n * 3), 3, h.p), u = un(take(Uint16Array, n * 2), 2, h.u), ix = take(Uint16Array, h.i), nn = take(Int8Array, n * 3), c = take(Uint8Array, n * 3), a = take(Uint8Array, n * 4), pad = (s, T) => { const d = new T(n * 4); for (let i = 0; i < n; i++) { d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; } return d; };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(pad(nn, Int8Array), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(pad(c, Uint8Array), 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(a), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1)); g.computeBoundingSphere(); g.name = k; N[k] = g;
  } tick(.6);
}
export async function ladeStoffe() { // alle Stoffe in einem Bildstapel, damit ein einziges Material für alles reicht
  const S = 1024, L = ['knete', 'holz', 'garn', 'leinen', 'pappe'], d = new Uint8Array(S * S * 4 * L.length);
  await Promise.all(L.map(async (k, i) => { const b = await (await fetch(`modelle/stoff_${k}.jpg`)).blob(), m = await createImageBitmap(b), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0); d.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); m.close?.(); }));
  const t = new THREE.DataArrayTexture(d, S, S, L.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
