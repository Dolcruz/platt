# Platt

![Platt](store/titelbild.jpg)

**Ein Knetfilm, in dem du den Hammer hast.** Tower Defense für die Meta Quest: Knetmonster klettern von allen Seiten auf deinen Tisch und wollen dein Lagerfeuer auspusten. Du haust sie platt, baust Türme aus der Vogelperspektive und ziehst dich in jeden Turm hinein, um ihn selbst zu steuern. Danach zeigt ein Huhn die besten Szenen im Kino.

*A clay movie, and you bring the hammer. Tower defense for Meta Quest, fully playable in English and German.*

Den Trailer gibt es [auf Deutsch](store/trailer-de.mp4) und [in English](store/trailer-en.mp4). Alles darin kommt aus dem Spiel, nur das Zimmer um den Tisch herum ist nachgestellt: In der Brille siehst du dort dein eigenes.

![Das Ensemble: sechzehn Knetmonster](store/bilder/ensemble.jpg)

## Was drin steckt

- **Vier Kulissen, vierundzwanzig Nächte:** Wiese, Winter, Pilzwald und der Schreibtisch, auf dem alles gebastelt wurde. Jede hat eigene Gegner, eigene Spielregeln und einen Boss.
- **Knete, die nachgibt:** Jeder Treffer hinterlässt eine Delle, und wer platt ist, bleibt auch platt liegen.
- **Drei Werkzeuge:** Hammer, Bratpfanne und Teigwalze, jedes mit eigenem Gewicht. Dazu Batzen zum Werfen und der Wumms.
- **Sechs Türme** mit je drei Ausbaustufen und zwei Meisterstufen. Von allein tun sie gemächlich ihre Arbeit, in deiner Nähe sind sie schneller, und mit dir drin viel stärker: Armbrust spannen, Brennglas halten, Leute angeln, Raketen lenken.
- **27 Einfälle:** Nach jeder Nacht suchst du dir einen aus, vom Kaugummi bis zur Discokugel.
- **Mixed Reality:** Das ganze Set steht als Modell auf deinem echten Tisch. Du kannst es drehen, größer ziehen, Monster mit zwei Fingern hochheben und vom Tisch werfen.
- **Filmmusik** mit einem Leitmotiv, das sich durch alle Kulissen zieht.
- **Einstellungen als Drehbuch:** Sprache, Schwierigkeit, Linkshänder, Spielen im Sitzen, Drehart, Komfortrand, Musik, Geräusche.

## Ausprobieren

Im Projektordner einen kleinen Webserver starten und `http://localhost:8000` öffnen. Am Rechner spielt man mit Maus und Tastatur, im Quest-Browser mit den Controllern:

```bash
python -m http.server 8000
```

## Steuerung auf der Quest

| | |
|---|---|
| Schwingen | zuhauen |
| Linker Stick | laufen |
| Rechter Stick | drehen, nach vorn drücken wechselt das Werkzeug |
| Linker Griff | einen Batzen Knete nehmen und werfen |
| A | in die Vogelperspektive und zurück |
| B | der Wumms, sobald er aufgeladen ist |
| Auf einen Turm zeigen, Abzug | hineinziehen und selbst schießen |
| Stick der freien Hand drücken | Drehbuch mit allen Einstellungen |

## Als App auf die Quest

```bash
cd app && npm install && npm run build
```

Danach liegt `app/platt.apk` da. Unter Windows installiert ein Doppelklick auf `INSTALLIEREN.bat` sie per USB, sonst geht `adb install -r platt.apk`. In der Brille steht sie unter "Unbekannte Quellen". Die App läuft auf [@iwer/native](https://www.npmjs.com/package/@iwer/native).

## Wie es gemacht ist

Reines JavaScript mit [three.js](https://threejs.org), kein Framework, kein Bauschritt für die Webversion. Alle Figuren, Türme und Kulissen sind mit Code geknetet und in `werkstatt/` gebacken: siebzehn Posen je Figur, zwölf Bilder in der Sekunde, wie beim echten Stop-Motion. Auch die Geräusche entstehen beim Start aus Code.

| Ordner | Inhalt |
|---|---|
| `js/` | das Spiel |
| `werkstatt/` | Figuren kneten und backen: `cd werkstatt && npm install && node backen.js`, mit Muster nur ein Teil: `node backen.js '^turm angel'` |
| `werkstatt/musik/` | die Partituren als Text und der Weg vom Text zur Musik (braucht fluidsynth und ffmpeg) |
| `werkstatt/film/` | der Trailer: Regie, Kamera, Schnitt und Tonmischung |
| `store/` | Bilder und Texte für den Store |
| `app/` | die eigenständige Quest-App |

## Lizenzen

three.js: MIT. Schrift Caveat Brush: SIL Open Font License, siehe `fonts/OFL.txt`. Die Musik wurde mit dem Soundfont FluidR3 GM von Frank Wen eingespielt (MIT).
