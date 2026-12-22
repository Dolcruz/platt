// Die vier Filmkulissen: Wege, Farben, Licht, Besonderheiten
export const KULISSEN = [
  { id: 'wiese', name: 'Die Wiese', kurz: 'Wiese', unter: 'Der Knetkönig will ans Feuer', boss: 'Knetkönig', schwer: 'leicht', start: 0,
    tore: [80, 22, -42, -98, -152, 142], schwung: .34, huegel: .34, baum: ['baum0', 'baum1'], bSc: .62, bN: 19, saat: 12, kiesel: 'kiesel', kN: 26, gras: 4200, grasF: ['#8fa848', '#6f8f3c', '#b3b555', '#577a44'], kugel: 'kugel_wiese', batzen: ['klumpen', [.5, .33, .18], 1], tier: 0,
    M: ['#6d8f42', '#46683c', '#8c9a48'], E: ['#8c6038', '#c08c56'], rand: ['#4a5e35', '#8c6038', '#6d4329', '#4d2f22'],
    himmel: { n0: [.03, .085, .17], n1: [.006, .012, .05], nh: [.085, .12, .2], t0: [.96, .76, .52], t1: [.22, .54, .68], st: [1, .86, .5], pol: 0 }, berge: [['#1d3a4e', '#6c9a8c'], ['#152b44', '#8fb0a0'], ['#101f38', '#b7c4ae']],
    key: [[.5, .74, 1.3], [2.5, 2.05, 1.5]], amb: [[.11, .17, .34], [.6, .73, .84]], bod: [[.045, .035, .06], [.34, .26, .17]], dunst: [[.05, .09, .16], [.72, .74, .66]], teil: { n: 90, f: [1, .75, .25], g: .035, tag: 0, h: [.4, 3], v: 0 } },
  { id: 'winter', name: 'Der Winter', kurz: 'Winter', unter: 'Glatteis, Schneebälle und Frostbert', boss: 'Frostbert', schwer: 'mittel', start: 230,
    tore: [98, 38, -34, -84, -146, 158], schwung: .5, huegel: .5, eis: { x: 8.2, z: -6.4, a: 6.4, b: 4.7 }, baum: ['tanne0', 'tanne1'], bSc: .62, bN: 21, saat: 31, kiesel: 'zucker', kN: 13, gras: 700, grasF: ['#c9b98a', '#b8a878', '#d8ceb0', '#a89a78'], kugel: 'kugel_winter', batzen: ['batzen_winter', [.92, .95, .97], .23], tier: 1, zier: 'christbaum', staub: [.9, .94, .97],
    M: ['#dbe5ea', '#aec6d8', '#f1efe8'], E: ['#8b9fae', '#b9c6cc'], rand: ['#dfe8ec', '#9db6c8', '#6d7f94', '#4a5468'],
    himmel: { n0: [.03, .1, .2], n1: [.006, .014, .06], nh: [.13, .2, .3], t0: [.98, .7, .58], t1: [.26, .5, .76], st: [.85, .93, 1], pol: 1 }, berge: [['#38587a', '#8aaac6'], ['#2a4466', '#a6bfd2'], ['#1c3252', '#c6d3dc']],
    key: [[.5, .72, 1.15], [1.75, 1.55, 1.3]], amb: [[.12, .18, .33], [.42, .52, .64]], bod: [[.07, .09, .14], [.34, .36, .4]], dunst: [[.1, .16, .26], [.66, .74, .84]], teil: { n: 420, f: [.95, .97, 1], g: .045, tag: 1, h: [0, 13], v: -1.1 } },
  { id: 'pilz', name: 'Der Pilzwald', kurz: 'Pilzwald', unter: 'Drei Brücken und der lange Lulatsch', boss: 'Lulatsch', schwer: 'schwer', start: 280,
    tore: [118, 62, -2, -58, -122, 178], schwung: .2, huegel: .42, graben: { r: 10.4, b: 1.55 }, stege: [90, -30, -150], ziel: [0, 0, 1, 1, 2, 2], baum: ['riesenpilz0', 'riesenpilz1'], bSc: .62, bN: 20, saat: 7, kiesel: 'kiesel', kN: 14, gras: 2500, grasF: ['#4f9a80', '#3f7a86', '#7a9a5a', '#5a6a9a'], kugel: 'kugel_pilz', batzen: ['batzen_pilz', [.75, .5, .85], 1], tier: 2,
    M: ['#47756a', '#38506e', '#6d7f58'], E: ['#6a4a62', '#a5808a'], rand: ['#3f6a5e', '#6a4a62', '#4a3050', '#2f2038'],
    himmel: { n0: [.05, .05, .16], n1: [.022, .008, .055], nh: [.06, .2, .24], t0: [.98, .6, .46], t1: [.34, .3, .66], st: [.6, 1, .92], pol: 0 }, berge: [['#2f2a5e', '#85609a'], ['#241f50', '#a87aa6'], ['#191440', '#cc9cac']],
    key: [[.52, .56, 1.2], [2.2, 1.75, 1.5]], amb: [[.15, .13, .33], [.6, .55, .8]], bod: [[.05, .07, .08], [.32, .26, .28]], dunst: [[.08, .08, .19], [.8, .68, .7]], teil: { n: 260, f: [.35, 1, .85], f2: [1, .55, .8], g: .04, tag: 0, h: [0, 8], v: .32 } },
  { id: 'tisch', name: 'Der Schreibtisch', kurz: 'Schreibtisch', unter: 'Alles, was du platt gemacht hast, kommt zurück', boss: 'Der Große Batzen', schwer: 'sehr schwer', start: 330,
    tore: [72, 14, -44, -98, -160, 132], schwung: .26, huegel: .05, wippen: [0, 2, 4], zier: 'nadelkissen', profil: 'buch', halm: 'schnipsel', staub: [.3, .6, .48], baum: ['bleistift0', 'bleistift1'], bSc: .8, bGr: 1.3, bN: 15, saat: 23, kiesel: 'krims', kN: 9, gras: 420, grasF: ['#f2ead8', '#e2738a', '#7cc3cc', '#ffd166'], kugel: 'kugel_wiese', batzen: ['batzen_winter', [.97, .95, .86], .23], tier: 3,
    M: ['#2c7a5e', '#256b53', '#338566'], E: ['#286350', '#2f7a60'], rand: ['#338566', '#1c4f3f', '#338566', '#143a30'],
    himmel: { n0: [.075, .05, .05], n1: [.012, .01, .024], nh: [.2, .115, .07], t0: [.98, .72, .42], t1: [.36, .52, .58], st: [.55, 1, .45], pol: 0 }, berge: [['#8a5a44', '#d8a878'], ['#5c3c42', '#c09a80'], ['#38283a', '#a8907e']],
    key: [[1.9, 1.32, .7], [2.5, 2.1, 1.6]], amb: [[.13, .12, .23], [.62, .66, .7]], bod: [[.07, .055, .05], [.34, .3, .24]], dunst: [[.1, .065, .06], [.72, .54, .36]], teil: { n: 120, f: [1, .85, .55], g: .026, tag: 0, h: [.5, 9], v: .1 } }
];
