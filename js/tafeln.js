// Pappe, Klebeband und Pinselschrift: Schilder, Turmetiketten, Merkzettel an den Controllern
import * as THREE from 'three';
import { clamp } from './hilfe.js';
import { T as uebersetze } from './sprache.js';
export const TINTE = '#2a1c14', ROT = '#c9402c', PAPIER = '#ecd9ae', BAND = '#e6cf9b', HELL = '#fff3da', PETROL = '#2f6f78'; const F = '"Caveat Brush", "Comic Sans MS", cursive';
export class Tafel {
  constructor(eltern, w, h, px, { leucht = false, rund = true } = {}) {
    const c = this.c = document.createElement('canvas'); c.width = this.W = Math.round(w * px); c.height = this.H = Math.round(h * px); this.x = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; this.w = w; this.h = h;
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.t, transparent: rund, alphaTest: rund ? .35 : 0, toneMapped: false, side: THREE.DoubleSide })); this.leucht = leucht; this.m.frustumCulled = false; eltern.add(this.m); this.alt = '';
  }
  neu(k) { if (k === this.alt) return false; this.alt = k; this.x.clearRect(0, 0, this.W, this.H); return true; }
  zettel(farbe = PAPIER, x0 = 0, y0 = 0, w = this.W, h = this.H, riss = 1) { const x = this.x, r = (n, s) => Math.sin(n * 12.9 + s * 78.2) * riss * this.H * .012; x.beginPath(); const n = 14; for (let i = 0; i <= n; i++) x.lineTo(x0 + 3 + (w - 6) * i / n, y0 + 5 + r(i, 1)); for (let i = 1; i <= 6; i++) x.lineTo(x0 + w - 5 + r(i, 2), y0 + (h - 5) * i / 6); for (let i = n; i >= 0; i--) x.lineTo(x0 + 3 + (w - 6) * i / n, y0 + h - 5 + r(i, 3)); for (let i = 5; i > 0; i--) x.lineTo(x0 + 5 + r(i, 4), y0 + (h - 5) * i / 6); x.closePath(); x.fillStyle = farbe; x.fill(); x.save(); x.clip(); x.globalAlpha = .06; x.strokeStyle = '#6b4a20'; for (let i = 0; i < 50; i++) { const a = (i * 97.3) % w, b = (i * 53.7) % h; x.lineWidth = 1 + i % 3; x.beginPath(); x.moveTo(x0 + a, y0 + b); x.lineTo(x0 + a + 60, y0 + b + (i % 7) - 3); x.stroke(); } x.restore(); }
  text(s, px, X, Y, { col = TINTE, al = 'left', max = 1e9, zeil = 1.12 } = {}) { if (!this.roh) s = uebersetze(s); const x = this.x; x.font = `${px}px ${F}`; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'middle'; const L = []; for (const a of String(s).split('\n')) { let l = ''; for (const w of a.split(' ')) { const t = l ? l + ' ' + w : w; if (x.measureText(t).width > max && l) { L.push(l); l = w; } else l = t; } L.push(l); } L.forEach((l, i) => x.fillText(l, X, Y + i * px * zeil)); return Y + L.length * px * zeil; }
  uebersetzt(s) { return uebersetze(s); }
  breite(s, px) { this.x.font = `${px}px ${F}`; return this.x.measureText(uebersetze(s)).width; }
  fertig() { this.t.needsUpdate = true; return this; }
  hell(tag) { this.m.material.color.setScalar(this.leucht ? 1 : .5 + .45 * tag); }
}
// Tastensymbol: runde Knöpfe als Kreis, der Rest als kleiner Controller mit rot markierter Stelle
export function taste(x, k, X, Y, s, hand = 1) {
  x.save(); x.translate(X, Y); x.scale(s / 40, s / 40); x.lineCap = x.lineJoin = 'round';
  if (/^[ABXY1-9EFHR]$/.test(k)) { x.beginPath(); x.arc(0, 0, 19, 0, 7); x.fillStyle = TINTE; x.fill(); x.font = `29px ${F}`; x.fillStyle = HELL; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, 0, 2); }
  else if (/^Maus|^WASD$|^Leer$/.test(k)) { if (k === 'WASD' || k === 'Leer') { x.fillStyle = TINTE; x.beginPath(); x.roundRect(-27, -13, 54, 26, 6); x.fill(); x.font = `19px ${F}`; x.fillStyle = HELL; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(uebersetze(k), 0, 1); } else { x.fillStyle = TINTE; x.beginPath(); x.roundRect(-13, -19, 26, 38, 12); x.fill(); x.fillStyle = '#ff5a40'; x.beginPath(); k === 'MausL' ? x.roundRect(-11, -17, 10, 16, [9, 0, 0, 0]) : x.roundRect(1, -17, 10, 16, [0, 9, 0, 0]); x.fill(); } }
  else { x.scale(hand, 1); x.lineWidth = 15; x.strokeStyle = TINTE; x.beginPath(); x.moveTo(2, -4); x.lineTo(-7, 17); x.stroke(); x.lineWidth = 17; x.beginPath(); x.moveTo(-6, -9); x.lineTo(9, -7); x.stroke(); const L = (w, c, p) => { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }, on = n => k.startsWith(n) ? '#ff5a40' : '#8d7a66'; L(6, on('Abzug'), [[15, 2], [19, 9], [14, 14]]); L(6, on('Griff'), [[-1, 6], [-6, 17]]); L(4, on('Stick'), [[-6, -15], [-6, -20]]); L(6, on('Stick'), [[-11, -21], [-1, -21]]); }
  x.restore();
}
// Liste aus [Taste, Text, neu?]
export function merkzettel(T, zeilen, kopf, hand, voll = -1) {
  voll = Math.round(voll * 25) / 25; const key = JSON.stringify([zeilen, kopf, voll]); if (!T.neu(key)) return; const H = 62, y0 = T.H - (zeilen.length + (kopf ? 1 : 0)) * H - 4; let y = y0; if (kopf) { T.zettel(ROT, 0, y, T.W, H + 4); T.text(kopf, 42, T.W / 2, y + H / 2 + (voll >= 0 ? -2 : 3), { col: HELL, al: 'center' }); if (voll >= 0) balken(T.x, 14, y + H - 11, T.W - 28, 9, voll, voll >= 1 ? '#fff3da' : '#ffd166'); y += H; }
  for (const [k, t, neu] of zeilen) { T.zettel(neu ? '#ffd166' : BAND, 0, y, T.W, H + 3); taste(T.x, k, 42, y + H / 2, 50, hand); let px = 42; while (T.breite(t, px) > T.W - 98 && px > 20) px--; T.text(t, px, 82, y + H / 2 + 3); y += H; } T.fertig();
}
export const knopfZeichen = (x, X, Y, r, f = '#e0a13a') => { x.fillStyle = f; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.strokeStyle = 'rgba(42,28,20,.45)'; x.lineWidth = r * .13; x.beginPath(); x.arc(X, Y, r * .74, 0, 7); x.stroke(); x.fillStyle = TINTE; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(X + (i % 2 ? 1 : -1) * r * .26, Y + (i > 1 ? 1 : -1) * r * .26, r * .13, 0, 7); x.fill(); } };
export const balken = (x, X, Y, w, h, v, f = '#ff7a2a') => { x.fillStyle = 'rgba(42,28,20,.3)'; x.fillRect(X, Y, w, h); x.fillStyle = f; x.fillRect(X, Y, w * clamp(v), h); };

export const stern = (x, X, Y, r, voll = true) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); x.lineJoin = 'round'; x.lineWidth = r * .16; x.strokeStyle = voll ? '#8a5a16' : 'rgba(42,28,20,.35)'; x.stroke(); x.fillStyle = voll ? '#ffc83d' : 'rgba(42,28,20,.16)'; x.fill(); };
