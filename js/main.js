import * as THREE from 'three';
import { ladeNetze, ladeStoffe } from './netze.js';
import { Schatten, U } from './stoff.js';
import { feld, tor, vorbereiten } from './gelaende.js';
import { Welt } from './welt.js';
import { Effekte } from './effekte.js';
import { Steuerung } from './steuerung.js';
import { gemerkt, HAMMER, nachtplan, Spiel } from './spiel.js';
import { TYPEN } from './bauten.js';
import { Ton } from './ton.js';
const APP = globalThis.PLATT_APP, $ = s => document.querySelector(s), canvas = $('#c'); // PLATT_APP setzt app/start.js in der eigenständigen Quest-App
const sag = t => { const m = $('#msg'); if (m) m.textContent = t; }, atem = () => new Promise(r => setTimeout(r)), balken = v => { const b = $('#wait b'); if (b) b.style.width = v * 100 + '%'; };

async function boot() {
  const ton = new Ton(); await Promise.allSettled([APP?.schrift ?? document.fonts.load('40px "Caveat Brush"')]); balken(.1); await ladeNetze(v => balken(v)); U.tStoff.value = await ladeStoffe(); balken(.75); await atem(); feld(gemerkt()?.kulisse || 0); vorbereiten(); balken(.85); await atem(); ton.vor(); balken(.95); await atem();
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.xr.enabled = true; R.xr.setReferenceSpaceType('local-floor'); R.xr.setFramebufferScaleFactor(1.0); R.info.autoReset = false;
  const scene = new THREE.Scene(), rig = new THREE.Group(), cam = new THREE.PerspectiveCamera(72, 1, .05, 400); cam.position.set(0, 1.65, 0); rig.add(cam); scene.add(rig); const welt = new Welt(scene), fx = new Effekte(scene), eing = new Steuerung(canvas, rig, cam), sch = new Schatten(R, scene), spiel = new Spiel({ scene, rig, cam, welt, fx, eing, ton });
  Promise.all([0, 1, 2].map(async i => createImageBitmap(await (await fetch(`modelle/plakat${i}.jpg`)).blob()))).then(l => { spiel.bilder = l; }).catch(() => { });
  const size = () => { if (R.xr.isPresenting) return; R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect > 1 ? 70 : 88; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
  const api = globalThis.platt = { spiel, R, scene, cam, rig, eing, ton, welt, fx, sch, THREE, tor, plan: nachtplan, HAMMER, TYPEN };
  let last = 0, uhr = 0, n = 0, pause = false, live = false, fern = 0; const ohr = { p: spiel.kopf, b: eing.blick, massstab: 1, glut: 1 };
  function schritt(dt, frame) {
    eing.update(dt, frame, frame ? R.xr.getReferenceSpace() : null, spiel.modus); uhr += dt; let tick = false; if (uhr * 12 >= n + 1) { n = Math.floor(uhr * 12); tick = true; } U.uZeit.value = uhr; if (tick) welt.tick(n); spiel.update(dt, tick, n); welt.update(); ohr.massstab = spiel.massstab; ohr.glut = spiel.glut; ton.update(ohr);
    if (tick) n % 2 && spiel.tag < .7 ? sch.feuer(1.75) : sch.mond(); // Schatten nur im Takt der Einzelbilder, abwechselnd
  }
  // Bildrate: Klick auf den rechten Stick zeigt sie am linken Zettel. Wird es dauerhaft eng, erst mehr Unschärfe am Rand, dann gröbere Modelle in der Ferne
  let fz = 0, fn = 0, schlimm = 0, lahm = 0; const mess = (ms) => { fz += ms; fn++; schlimm = Math.max(schlimm, ms); if (fz > 1000) { spiel.rate = api.rate = { bilder: Math.round(fn * 1000 / fz), schlimm: Math.round(schlimm), zeichnen: R.info.render.calls, dreiecke: R.info.render.triangles }; if (R.xr.isPresenting) { const soll = R.xr.getSession()?.frameRate || 72; fern = fn * 1000 / fz < soll * .9 ? Math.min(1, fern + .15) : fern; R.xr.setFoveation(Math.max(.45, fern)); lahm = fn * 1000 / fz < soll * .9 ? lahm + 1 : 0; if (lahm > 4 && spiel.sparen > .4) { spiel.sparen -= .3; lahm = 0; } } fz = fn = schlimm = 0; } };
  schritt(1 / 60, null); sch.mond(); sch.feuer(1.75); // Schattenkarten müssen vor dem ersten Bild da sein
  R.setAnimationLoop((t, frame) => { const roh = t - last; last = t; if (pause && !api.immer) return; R.info.reset(); const dt = Math.min(.05, Math.max(.001, roh / 1000)); schritt(api.dt ?? dt, frame); R.render(scene, cam); mess(roh); });
  // Bildschirmfassung: Zeilen am unteren Rand statt Zettel an den Controllern
  const info = $('#info'); let alt = ''; spiel.html = s => { if (!info || !live || R.xr.isPresenting) return; const tp = s.tipp(), zr = s.zeig[1], w = s.auswahl, l = [`<b>${s.geld}</b> Knöpfe`, s.zustand === 'nacht' ? `Glut <b>${Math.ceil(s.glut)}</b>, noch <b>${s.plan.length + s.wesen.lebend}</b><i></i>${s.wuT > 0 ? '<b>Wumms!</b>' : `Wumms ${Math.floor(s.wu * 100)} %`}` : `Vor Nacht <b>${s.nacht}</b>`], k = s.modus === 'boden' ? 'WASD laufen, Klick Hammer, F Batzen werfen oder Kleine packen, E Wumms, Leertaste Vogelblick' : s.modus === 'vogel' ? '1 bis 9 Bauteil wählen, Klick hinstellen oder landen, rechte Maustaste Turm ausbauen, Leertaste zurück' : 'Klick halten und loslassen, Leertaste Vogelblick, E runter'; const h = `<p>${l.join('<i></i>')}</p>${tp ? `<p class="t">${tp[1]}</p>` : ''}<p class="k">${k}</p>`; if (h !== alt) { alt = h; info.innerHTML = h; } $('#kreuz').hidden = s.modus === 'vogel' && !eing.fest(); $('#kreuz').style.cssText = s.modus === 'vogel' ? `left:${(eing.maus.x + 1) * 50}%;top:${(1 - eing.maus.y) * 50}%` : eing.fest() ? '' : `left:${(eing.maus.x + 1) * 50}%;top:${(1 - eing.maus.y) * 50}%`; };
  const los = () => { ton.init(); live = eing.aktiv = true; document.body.classList.add('play'); size(); }, ende = () => { live = eing.aktiv = false; document.body.classList.remove('play'); document.exitPointerLock?.(); size(); };
  const vrB = $('#vr'), deskB = $('#desk'); let kann = false; try { kann = !!(await navigator.xr?.isSessionSupported('immersive-vr')); } catch { } if (!kann && !APP) { const pol = document.permissionsPolicy || document.featurePolicy; sag(!('xr' in navigator) ? 'Dieser Browser kann kein VR. Mit Maus und Tastatur geht es trotzdem.' : pol && !pol.allowsFeature?.('xr-spatial-tracking') ? 'In diesem eingebetteten Fenster ist VR gesperrt. Mit Maus und Tastatur geht es trotzdem.' : 'Keine VR-Brille gefunden. Mit Maus und Tastatur geht es trotzdem.'); }
  if (vrB) vrB.hidden = !kann; if (deskB) deskB.classList.toggle('main', !kann);
  const rein = async () => { try { ton.init(); const s = await navigator.xr[APP && navigator.xr.offerSession ? 'offerSession' : 'requestSession']('immersive-vr', { requiredFeatures: ['local-floor'] }); await R.xr.setSession(s); R.xr.setFoveation(.45); const f = s.supportedFrameRates; if (f && s.updateTargetFrameRate) { const w = [...f].filter(x => x <= 72.5).pop(); if (w) s.updateTargetFrameRate(w).catch(() => { }); } los(); setTimeout(() => { if (spiel.zustand === 'titel') spiel.stelle(0, 4.55); }, 700); s.addEventListener('visibilitychange', () => { pause = s.visibilityState === 'hidden'; s.visibilityState === 'visible' ? ton.ctx?.resume?.() : ton.ctx?.suspend?.(); }); s.addEventListener('end', () => { pause = false; ton.ctx?.resume?.(); ende(); if (APP) setTimeout(rein, 300); }); } catch (e) { console.error('VR ließ sich nicht starten: ' + e.message); sag('VR ließ sich nicht starten: ' + e.message); } };
  if (vrB) vrB.onclick = rein; if (deskB) deskB.onclick = () => { los(); try { canvas.requestPointerLock?.()?.catch?.(() => { }); } catch { } }; const q = $('#quit'); if (q) q.onclick = ende; document.addEventListener('visibilitychange', () => { if (R.xr.isPresenting) return; pause = document.hidden; ton.ctx && (document.hidden ? ton.ctx.suspend() : ton.ctx.resume()); });
  api.schritt = schritt; balken(1); document.body.classList.add('ready'); document.body.dataset.ready = 1; if (APP) rein();
}
boot().catch(e => { console.error(e); sag('Start fehlgeschlagen: ' + e.message); document.body.classList.add('ready'); });
