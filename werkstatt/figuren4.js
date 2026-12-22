// Der Titel lebt: fünf Buchstaben aus Knete mit Beinen, Armen und Gesicht. Platt gehauen kippen sie nach hinten und bleiben lesbar liegen.
import { cap, clamp, ell, hex, knead, marble, mix, noise, rng, smax, smin, sst } from './kneten.js';
import { THREE, eye, merge } from './teile.js';
import { IVORY, tooth } from './figuren.js';
const B = { // Striche [von, bis], Hüften, Schultern, Augen, Mund (x, y, Breite, Höhe)
  P: { s: [[[-.24, .42], [-.25, 1.42]], [[-.25, 1.42], [.1, 1.43]], [[.1, 1.43], [.3, 1.27]], [[.3, 1.27], [.3, 1.07]], [[.3, 1.07], [.1, .9]], [[.1, .9], [-.24, .88]]], h: [-.33, -.13], a: [[-.4, .92], [.42, 1.08]], e: [[-.13, 1.46, .115], [.12, 1.45, .09]], m: [.02, 1.16, .15, .1], loch: 1, f: ['#d8432f', '#8f1f2c'] },
  L: { s: [[[-.24, .44], [-.22, 1.5]], [[-.24, .42], [.32, .41]]], h: [-.22, .22], a: [[-.38, .98], [-.06, .95]], e: [[-.31, 1.33, .1], [-.12, 1.36, .12]], m: [-.2, 1.08, .13, .065], f: ['#f0a62c', '#c4611d'] },
  A: { s: [[[-.36, .42], [-.03, 1.5]], [[-.03, 1.5], [.36, .42]], [[-.24, .78], [.24, .78]]], h: [-.35, .35], a: [[-.3, .98], [.3, .98]], e: [[-.12, 1.38, .1], [.1, 1.4, .125]], m: [0, 1.04, .1, .085], loch: 1, f: ['#2f9d8f', '#1d5a68'] },
  T: { s: [[[0, .42], [0, 1.4]], [[-.42, 1.41], [.42, 1.43]]], h: [-.1, .1], a: [[-.15, .9], [.15, .9]], e: [[-.15, 1.45, .12], [.13, 1.45, .1]], m: [0, 1.17, .12, .07], f: ['#4f7fc4', '#2c3a7a'] },
  U: { s: [[[0, .42], [.02, 1.4]], [[-.42, 1.44], [.42, 1.4]]], h: [-.1, .1], a: [[-.15, .92], [.15, .92]], e: [[-.13, 1.45, .095], [.14, 1.45, .125]], m: [.01, 1.16, .125, .08], f: ['#e0668c', '#9a2f6a'] }
};
export const buchstabe = k => ({ p = 0, q = 0, a: att = 0, z: zap = 0, w = 0 }, seed) => {
  const D = B[k], [HELL, DUNKEL] = D.f.map(hex), MAUL = hex('#4a1022'), ZUNGE = hex('#f08a92'), a = p * Math.PI * 2, S = Math.sin(a), C = Math.cos(a), bob = Math.abs(C) * .055 + att * .05, sw = (S * .09 + (zap ? (w - .5) * .36 : 0)) * (1 - q), R0 = .158, up = zap || att, off = clamp(.55 + .3 * Math.sin(a * 2) + att * .9 + zap * .8 + q * .5);
  // liegen: um die Fersen nach hinten kippen, dann breit und dünn
  const kipp = q <= .35 ? q / .35 * .5 : mix(.5, Math.PI / 2, sst(.35, .8, q)), ck = Math.cos(kipp), sk = Math.sin(kipp), breit = mix(1, 1.22, q), dick = mix(1, .3, q * q), drehe = g => { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * breit, y = P.getY(i) * breit, z = P.getZ(i) * dick; P.setXYZ(i, x, y * ck + z * sk + sk * .2 * dick, -y * sk + z * ck + sk * .85); let u = N.getX(i) / breit, v = N.getY(i) / breit, t = N.getZ(i) / dick; const l = Math.hypot(u, v, t) || 1; u /= l; v /= l; t /= l; N.setXYZ(i, u, v * ck + t * sk, -v * sk + t * ck); } return g; };
  const beine = [-1, 1].map((s, i) => { const h = D.h[i], v = s * S; return zap ? { a: [h, .4 + bob, 0], b: [h + s * .12, .1, (w ? s : -s) * .2] } : { a: [h, .4 + bob, 0], b: [mix(h * 1.03, h + s * .07, q), .08 + Math.max(0, s * C) * .13 * (1 - q), v * .2 * (1 - q) + .03] }; });
  const arme = D.a.map(([x, y], i) => { const s = i ? 1 : -1, v = -s * S; const o = mix(0, 1, up), e = [x + s * mix(mix(.17, .1, q), .2, o), y + mix(-.13, .1, o) + bob, .05 + v * .05], h = [x + s * mix(mix(.18, .1, q), .24, o), y + mix(-.34, .36, o) + bob, mix(.1 + v * .18, .1, o)]; return { a: [x - s * .06, y + bob, 0], b: e, c: h }; });
  const maul = (x, y, z) => ell(x - D.m[0], y - bob - D.m[1], z - (D.loch ? 0 : .17), D.m[2], Math.max(.03, D.m[3] * (D.loch ? .9 + off * .25 : .35 + off)), D.loch ? 1 : .13);
  const f = (x, y, z) => { const c = Math.cos(sw), s = Math.sin(sw), X = x * c - (y - .4) * s, Y = x * s + (y - .4) * c + .4, zz = z * .92; let b = 9; for (const [p0, p1] of D.s) b = smin(b, cap(X, Y - bob, zz, [...p0, 0], [...p1, 0], R0), .07); if (D.loch) b = Math.max(b, -9); else b = smax(b, -maul(X, Y, z), .03);
    for (const L of beine) { b = smin(b, cap(x, y, z, L.a, [L.b[0], L.b[1] + .05, L.b[2] - .02], .075, .062), .07); b = smin(b, ell(x - L.b[0], y - L.b[1], z - L.b[2] - .06, .095, .07, .145), .04); }
    for (const A of arme) { b = smin(b, cap(x, y, z, A.a, A.b, .046, .038), .04); b = smin(b, cap(x, y, z, A.b, A.c, .038, .042), .03); b = smin(b, Math.hypot(x - A.c[0], y - A.c[1], z - A.c[2]) - .068, .03); }
    return b - .014 * noise(x * 5 + seed, y * 5, z * 5) - .011 * Math.abs(noise(x * 9, y * 9 + seed, z * 9)) - .004 * noise(x * 19, y * 19, z * 19 + seed); };
  const farbe = (x, y, z) => { const c = Math.cos(sw), s = Math.sin(sw), X = x * c - (y - .4) * s, Y = x * s + (y - .4) * c + .4; if (!D.loch && maul(X, Y, z) < .012 && z > .03) return [...(Y - bob < D.m[1] - D.m[3] * .1 && z < .12 ? ZUNGE : MAUL), .3]; let F = marble(HELL, DUNKEL, x, y, z, 1.5).map((v, i) => mix(HELL[i], v, .55)); return [...F.map((v, i) => mix(v, DUNKEL[i], sst(.24, .04, y) * .7)), .5]; };
  const T = [knead(f, [-.86, zap ? -.1 : -.02, -.36], [.86, 1.85, .4], .021, farbe)], at = (g, x, y, z) => { const c = Math.cos(sw), s = Math.sin(sw), v = y + bob - .4; T.push(g.rotateZ(-sw).translate(x * c + v * s, -x * s + v * c + .4, z)); }, r = rng(7 + k.charCodeAt(0));
  if (D.loch) { const [mx, my, mw, mh] = D.m; [-.5, .1, .6].forEach((u, i) => at(tooth(.03 + r() * .01, .075, 1, (r() - .5) * .4, i, IVORY), mx + u * mw, my - mh * (.62 - .2 * u * u) + .02, .06)); } else { const [mx, my, mw, mh] = D.m; [-.45, .35].forEach((u, i) => at(tooth(.026, .06, 0, (r() - .5) * .4, i, IVORY), mx + u * mw, my + mh * (.3 + off) * .8 - .01, .15)); }
  for (const [i, [x, y, e]] of D.e.entries()) at(eye(e, i + 1, [noise(seed, i, 1) * .3, noise(seed, i, 5) * .22 + q * .2, 1]), x, y, .1 + e * .25);
  return drehe(merge(T));
};
export const ARTEN4 = Object.fromEntries(Object.keys(B).map(k => ['titel' + k, { f: buchstabe(k), n: [2600, 800] }]));
