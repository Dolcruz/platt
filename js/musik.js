// Filmmusik: spielt die Schleifen aus musik/ und blendet zwischen Tag, Nacht, Boss und Kino. Nachts gibt es eine zweite Ebene
// mit Trommeln und Blech, die auf den Takt genau mitläuft und lauter wird, wenn es eng wird. Jede Schleife wird samt Nachhall
// abgespielt und die nächste genau auf ihren letzten Schlag gesetzt, so gibt es keine hörbare Naht.
const HITZE = [0, .55, .85, 1.1];
export class Orchester {
  constructor(ton) { this.t = ton; this.puf = {}; this.holt = {}; this.fehlt = {}; this.lang = null; this.S = null; this.frei = 0; this.laut = .95; }
  hol(n) {
    if (this.puf[n] || this.holt[n] || this.fehlt[n]) return; const c = this.t.ctx; this.holt[n] = 1; (async () => { try { this.lang ??= await (await fetch('musik/musik.json')).json(); const r = await fetch(`musik/${n}.ogg`); if (!r.ok) throw 0; this.puf[n] = await c.decodeAudioData(await r.arrayBuffer()); } catch { this.fehlt[n] = 1; } delete this.holt[n]; })();
  }
  brauche(l) { const k = l.join(); if (k === this.brk) return; this.brk = k; l.forEach(n => this.hol(n)); for (const n in this.puf) if (!l.includes(n) && this.S?.n !== n && this.S?.n + '_heiss' !== n) delete this.puf[n]; }
  quelle(n, g, t) { const b = this.puf[n]; if (!b) return null; const q = this.t.ctx.createBufferSource(); q.buffer = b; q.connect(g); q.start(t); return q; }
  aus(S, now, d) { if (!S) return; for (const g of [S.g, S.h]) { g.gain.cancelScheduledValues?.(now); g.gain.setTargetAtTime(0, now, d); } for (const q of S.q) try { q.stop(now + d * 7); } catch { } }
  // Kurzer Einwurf (Sieg, Boss kommt, Feuer aus): die Schleife macht solange Platz
  einwurf(n, dauer) { const c = this.t.ctx, b = this.puf[n]; if (!c || !b) return false; const g = c.createGain(); g.gain.value = this.laut * 1.05; g.connect(this.ziel()); if (this.E) try { this.E.g.gain.setTargetAtTime(0, c.currentTime, .08); } catch { } this.E = { g, q: this.quelle(n, g, c.currentTime + .02) }; this.frei = c.currentTime + (dauer ?? this.lang[n] * .8); return true; }
  ziel() { return this.or ??= (() => { const g = this.t.ctx.createGain(); g.gain.value = 1; g.connect(this.t.m); return g; })(); }
  // soll: Name der Schleife oder null; stufe 0 bis 3. Liefert true, solange das Orchester zuständig ist
  update(soll, stufe) {
    const c = this.t.ctx, now = c.currentTime; if (soll && this.fehlt[soll]) { if (this.S) { this.aus(this.S, now, .2); this.S = null; } return false; } let S = this.S; const pause = now < this.frei;
    if (S && S.n !== soll) { this.aus(S, now, soll ? .18 : .35); S = this.S = null; } if (!S && soll && this.puf[soll] && !pause) { const g = c.createGain(), h = c.createGain(); g.gain.value = this.laut; h.gain.value = 0; g.connect(this.ziel()); h.connect(this.ziel()); S = this.S = { n: soll, g, h, q: [], z: now + .06, L: this.lang[soll], hz: -1 }; }
    if (S) { if (now > S.z + 1) S.z = now + .05; if (now > S.z - .3) { for (const [n, g] of [[S.n, S.g], [S.n + '_heiss', S.h]]) { const q = this.quelle(n, g, S.z); if (q) S.q.push(q); } S.q = S.q.slice(-4); S.z += S.L; } const d = pause ? .16 : 1, z = HITZE[stufe] * this.laut * d; if (S.hz !== z + d) { S.hz = z + d; S.g.gain.setTargetAtTime(this.laut * d, now, pause ? .06 : .4); S.h.gain.setTargetAtTime(z, now, pause ? .06 : .9); } }
    return true;
  }
}
