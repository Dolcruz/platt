// Einstieg der Quest-App: Schrift laden, dann das ganz normale Spiel starten.
const schrift = async () => { const f = new FontFace('Caveat Brush', 'url(fonts/caveat.woff2)'); await f.load(); document.fonts.add(f); };
globalThis.PLATT_APP = { schrift: schrift() };
import('../js/main.js');
