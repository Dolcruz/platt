# Platt

Ein Tower-Defense-Spiel für die Meta Quest, gemacht wie ein Knetfilm. Knetmonster wollen dein Lagerfeuer auspusten. Du haust sie mit dem Hammer platt, baust Türme aus der Vogelperspektive und ziehst dich in jeden Turm hinein, um ihn selbst zu steuern.

Läuft als eigene App auf der Quest, im Quest-Browser und mit Maus und Tastatur am Rechner. Reines JavaScript mit [three.js](https://threejs.org), kein Framework. Alle Figuren, Türme und Kulissen sind mit Code geknetet und in `werkstatt/` gebacken.

## Ausprobieren

Im Projektordner einen kleinen Webserver starten und `http://localhost:8000` öffnen:

```bash
python -m http.server 8000
```

## Als App auf die Quest

```bash
cd app && npm install && npm run build
```

Danach liegt `app/platt.apk` da. Unter Windows installiert ein Doppelklick auf `INSTALLIEREN.bat` sie per USB, sonst geht `adb install -r platt.apk`. In der Brille steht sie unter "Unbekannte Quellen". Die App läuft auf [@iwer/native](https://www.npmjs.com/package/@iwer/native).

## Neu backen

Nur nötig, wenn sich an den Figuren selbst etwas ändert:

```bash
cd werkstatt && npm install && node backen.js
```

`node backen.js '^turm angel'` backt nur, was zum Muster passt.

## Lizenzen

three.js: MIT. Schrift Caveat Brush: SIL Open Font License, siehe `fonts/OFL.txt`.
