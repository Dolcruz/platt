// Einfälle: nach jeder Nacht liegen drei Karten aus. Eine davon zerschlagen, sie gilt bis zum Ende des Films.
import * as THREE from 'three';
import { N } from './netze.js';
import { stoff } from './stoff.js';
import { hoehe } from './gelaende.js';
import { netz } from './welt.js';
import { HELL, ROT, stern, Tafel, TINTE } from './tafeln.js';
import { clamp, V } from './hilfe.js';
const SCHLAG = '#c9402c', WURF = '#2f6f78', TURMF = '#b9862c', WELT = '#7a4a86';
// id: [Name, Text, Farbe, wie oft, Bild (Netz, Größe, Höhe, Drehung), Bedingung]
export const EINF = {
  feder: ['Federgriff', 'Du haust ein Viertel härter zu.', SCHLAG, 3, ['hammer3', .5, -.12, 0, -.5]],
  voll: ['Volltreffer', 'Weit ausholen lohnt sich: doppelter Schaden.', SCHLAG, 1, ['hammer1', .52, -.14, 0, .5]],
  gummi: ['Kaugummi', 'Wen du triffst, der klebt drei Sekunden fest.', SCHLAG, 1, ['batzen_pilz', .75, .1]],
  flummi: ['Flummi', 'Weggehauene hüpfen weiter, mitten in die anderen.', SCHLAG, 1, ['kugel_wiese', .13, .1]],
  beben: ['Nachbeben', 'Jeder Bodenschlag bebt ein zweites Mal, aber größer.', SCHLAG, 1, ['walze2', .32, -.12, 0, .3]],
  eisen: ['Heißes Eisen', 'Deine Treffer trocknen die Knete aus. Trockene bröckeln.', SCHLAG, 1, ['pfanne2', .5, -.18, 0, -.35]],
  domino: ['Domino', 'Wer durch die Luft fliegt, wirft doppelt so hart um.', WURF, 1, ['knopf', 1.7, .1, 1.3, 0]],
  popcorn: ['Popcorn', 'Jeder achte Platte platzt und reißt die anderen mit.', WELT, 1, ['popcorn', .78, -.08]],
  klump: ['Dreierpack', 'Deine Batzen zerplatzen in drei kleine.', WURF, 1, ['klumpen', .72, .1]],
  magnet: ['Klebefinger', 'Deine Batzen finden ihr Ziel fast von allein.', WURF, 1, ['klebeband', .16, .05, 1.2, 0]],
  riese: ['Riesenbatzen', 'Batzen werden anderthalbmal so groß.', WURF, 2, ['klumpen', .95, .1]],
  ueber: ['Überstunden', 'Türme arbeiten ein Fünftel schneller.', TURMF, 3, ['bolzen2', .55, .08, 0, .7], 'turm'],
  weit: ['Weitsicht', 'Türme sehen ein Stück weiter.', TURMF, 2, ['knopf', 1.7, .1, 1.3, 0], 'turm'],
  chef: ['Chef kommt', 'Türme sind nach deinem Besuch doppelt so lange auf Zack.', TURMF, 1, ['regiestuhl', .32, -.08], 'turm'],
  ware: ['Heiße Ware', 'Turmtreffer trocknen die Knete aus.', TURMF, 1, ['flamme0', .34, -.05], 'turm'],
  floh: ['Flohmarkt', 'Türme und Ausbau kosten ein Fünftel weniger.', TURMF, 2, ['topf', .42, .02]],
  regen: ['Knopfregen', 'Dreier, Fünfer und Zehner bringen doppelt Knöpfe.', WELT, 1, ['knopf', 1.7, .1, 1.3, 0]],
  spar: ['Sparschwein', 'Nach jeder Nacht wächst dein Erspartes, bis 60 Knöpfe.', WELT, 2, ['ei', 1.3, -.04]],
  holz: ['Dickes Holz', 'Das Feuer hält ein Drittel mehr aus.', WELT, 2, ['feuerstelle', .16, -.04]],
  funken: ['Funkenflug', 'Das Feuer wehrt sich und spuckt Funken.', WELT, 2, ['flamme2', .36, -.08]],
  akku: ['Wumms-Akku', 'Der Wumms lädt viel schneller.', SCHLAG, 1, ['hammer2', .5, -.12, 0, -.5]],
  lupe: ['Zeitlupe', 'Bei jedem Fünfer läuft kurz alles langsam. Nur du nicht.', WELT, 1, ['projektor', .16, -.06]],
  kumpel: ['Knetkumpel', 'Ein kleiner Blauer kämpft an deiner Seite.', WELT, 3, ['kumpel_0', .42, -.06]],
  huhn: ['Hühnerhilfe', 'Das Huhn wirft Eier. Sie explodieren.', WELT, 2, ['huhn_0', .34, -.06]],
  disco: ['Discokugel', 'Ab und zu müssen alle tanzen.', WELT, 1, ['mond', .15, .1]],
  fell: ['Dickes Fell', 'Du hältst zwei Beulen mehr aus.', WELT, 2, ['puff', 2.6, .08]],
  nochmal: ['Zweiter Take', 'Geht das Feuer aus, geht es einmal pro Nacht wieder an.', WELT, 1, ['klappe_brett', .26, .08]]
};
export const ziehen = (hab, hatTurm, r = Math.random) => { // drei verschiedene, möglichst aus verschiedenen Ecken
  const L = Object.keys(EINF).filter(k => (hab[k] || 0) < EINF[k][3] && (EINF[k][5] !== 'turm' || hatTurm)), o = []; while (o.length < 3 && L.length) { const G = L.filter(k => !o.some(x => EINF[x][2] === EINF[k][2])), P = G.length && r() < .8 ? G : L, k = P[r() * P.length | 0]; o.push(k); L.splice(L.indexOf(k), 1); } return o;
};
const ORT = [[-1.18, 3.0, .38], [0, 2.72, 0], [1.18, 3.0, -.38]];
export class Karten {
  constructor(scene, spiel) {
    this.s = spiel; this.an = []; this.l = ORT.map(([x, z, ry], i) => { const g = new THREE.Group(), b = netz(N.karte), t = new Tafel(g, .53, .43, 900, { rund: false }), o = netz(N.knopf, stoff({ sc: 1.6 })); b.scale.set(1, 1, 1); t.m.position.set(0, 1.105, .045); g.add(b, o); g.position.set(x, 0, z); g.rotation.y = ry; g.visible = false; scene.add(g); return { g, t, o, k: 0, i }; });
  }
  zeige(ids) { this.an = ids; this.l.forEach((c, i) => { c.id = ids[i]; c.k = -.18 * i; c.g.visible = false; c.aus = 0; if (!c.id) return; c.g.position.y = hoehe(c.g.position.x, c.g.position.z); this.male(c); }); if (ids.length) this.s.ton.papier(this.l[1].g.position); }
  male(c) { const [n, t, f, mal, [m, g, y, rx = 0, rz = 0]] = EINF[c.id], T = c.t, x = T.x, st = this.s.hat(c.id); T.alt = Math.random(); x.fillStyle = '#f1e2bd'; x.fillRect(0, 0, T.W, T.H); x.fillStyle = f; x.fillRect(0, 0, T.W, 98); let p = 74; while (T.breite(n, p) > T.W - 30) p--; T.text(n, p, T.W / 2, 52, { col: HELL, al: 'center' }); T.text(t, 47, T.W / 2, 142, { al: 'center', max: T.W - 34, zeil: 1.06 }); if (st) { for (let i = 0; i < mal; i++) stern(x, T.W / 2 + (i - (mal - 1) / 2) * 44, T.H - 26, 17, i <= st); } T.fertig(); c.o.geometry = N[m]; c.o.scale.setScalar(g); c.y = 1.5 + y; c.o.position.set(0, c.y, .1); c.o.rotation.set(rx, .4, rz, 'YXZ'); c.g.scale.setScalar(1); }
  get offen() { return this.an.length > 0; }
  mitte(i) { const c = this.l[i]; return V(c.g.position.x, c.g.position.y + 1.3, c.g.position.z); }
  nimm(i) { // Karte zerspringt, die anderen klappen weg
    const c = this.l[i], s = this.s; if (!this.offen || !c?.id || c.k < 1) return; const p = this.mitte(i), id = c.id; this.an = []; c.g.visible = false; for (const o of this.l) if (o !== c) o.aus = 1; s.fx.ding('halbkarte', p.clone().add(V(-.15, 0, .05)), V(-1.8, 3.4, 1.2), 1); s.fx.ding('halbkarte', p.clone().add(V(.15, 0, .05)), V(1.9, 3.1, .8), -1); s.fx.spritzer(p, 26, [[.95, .88, .7], [.9, .3, .2], [.95, .75, .25], [.25, .6, .65]], 4, .06); s.ton.papier(p, 1); s.ton.melodie([69, 73, 76, 81, 85], 'kal', .06, .5); s.puls(1, 120); s.einfall(id);
  }
  fort() { this.an = []; for (const o of this.l) o.aus = 1; }
  update(dt, tick, n) {
    if (!tick) return; for (const c of this.l) { if (!c.id) { c.g.visible = false; continue; } if (c.aus > 0) { c.aus -= 1 / 3.5; c.g.scale.y = Math.max(.01, c.aus); if (c.aus <= 0) { c.g.visible = false; c.id = null; } continue; } if (!this.offen) continue; if (c.k < 1) { c.k += 1 / 6; if (c.k <= 0) continue; c.g.visible = true; c.g.scale.set(1, [.2, .8, 1.14, .94, 1.03, 1][Math.min(5, c.k * 6 | 0)], 1); }
      const z = [0, 1].some(i => this.s.zeig[i]?.art === 'karte' && this.s.zeig[i].i === c.i); c.g.scale.x = c.g.scale.z = z ? 1.08 : 1; if (c.k >= 1) c.g.scale.y = z ? 1.05 : 1; c.o.rotation.y = .5 * Math.sin(n * .16 + c.i * 2); c.o.position.y = c.y + .012 * Math.sin(n * .5 + c.i); c.t.hell(1); }
  }
}
