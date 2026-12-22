# Was noch bis in den Store fehlt

Alles, was in den Dateien steckt, ist fertig: Spiel, Texte, Bilder, Trailer, Datenschutztext. Der Rest hängt an einem Meta-Konto und an einer echten Brille, das kann nur ein Mensch erledigen.

## 1. Auf der Brille prüfen

- [ ] Eine ganze Kulisse durchspielen und in den Einstellungen des Entwicklermodus die Bildrate mitlaufen lassen. Das Ziel sind 72 Bilder pro Sekunde, auch in den vollen Nächten ab Nacht fünf.
- [ ] Den Tisch im echten Zimmer aufstellen, drehen, größer ziehen und einmal die Brille absetzen und wieder aufsetzen.
- [ ] Einmal im Sitzen und einmal mit links spielen.
- [ ] Fünf Bildschirmfotos direkt auf der Brille machen, eins davon im eigenen Zimmer. Die Bilder in `store/bilder/` kommen aus dem Spiel, das Zimmer im Trailer ist aber gemalt. Ein echtes Foto wirkt dort besser und ist ehrlicher.

## 2. Konto und App-Seite

- [ ] Auf [developers.meta.com](https://developers.meta.com/vr/resources/publish-developer-dashboard-overview/) ein Entwicklerteam anlegen und bestätigen.
- [ ] Eine neue App anlegen, Name Platt.
- [ ] Einen eigenen Schlüssel zum Unterschreiben erzeugen und **gut aufheben**. Die APK aus diesem Projekt ist mit einem Testschlüssel unterschrieben. Für den Store braucht es einen richtigen, und jedes spätere Update muss denselben tragen. Der Schlüssel gehört nie ins Repo.
- [ ] Die APK zuerst in den Kanal Alpha [hochladen](https://developers.meta.com/vr/resources/publish-upload-overview/) und Freunde per E-Mail einladen. So spielt sie sich schon wie aus dem Store.

## 3. Angaben

- [ ] Texte aus `TEXTE.md`, Bilder und Trailer aus diesem Ordner eintragen, siehe [Bildvorgaben](https://developers.meta.com/vr/resources/asset-guidelines/).
- [ ] `DATENSCHUTZ.md` irgendwo ins Netz stellen und die Adresse unter "Details" eintragen. Vorher Name und Kontakt ergänzen.
- [ ] Den Fragebogen zur [Altersfreigabe (IARC)](https://developers.meta.com/vr/policy/app-policies/) ausfüllen. Ehrliche Antworten: harmlose Comicgewalt gegen Fantasiefiguren, kein Blut, keine Käufe, kein Austausch mit anderen Spielern.
- [ ] Die [Altersgruppe](https://developers.meta.com/vr/resources/age-groups/) selbst festlegen. Bei gemischtem Publikum verlangt Meta eine eigene Altersabfrage im Spiel, bei "Jugendliche und Erwachsene (13+)" nicht. Mit 13+ geht es also ohne Umbau.
- [ ] Die [Datenabfrage](https://developers.meta.com/vr/resources/publish-data-use/) betrifft nur Funktionen der Meta-Plattform wie Konto oder Bestenlisten. Platt benutzt keine davon.

## 4. Abschicken

- [ ] Die [technischen Regeln](https://developers.meta.com/vr/resources/publish-quest-req/) einmal durchgehen und [einreichen](https://developers.meta.com/vr/resources/publish-submit/).
