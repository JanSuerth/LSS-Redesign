# LSS-Redesign

Ein anpassbares Kartenlayout und übersichtlichere Einsatzfenster für Leitstellenspiel, MissionChief und Meldkamerspel.

## Installation

1. Installiere [Tampermonkey](https://www.tampermonkey.net/).
2. Öffne den [LSS-Redesign-Installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) und installiere ihn in Tampermonkey. Wenn du noch die ältere Einzeldatei nutzt, ersetze den Inhalt des vorhandenen Tampermonkey-Eintrags durch den Installer, damit deine Einstellungen erhalten bleiben.
3. Lade die Spielübersicht neu. Unter **Ansicht** kannst du das Layout einstellen.

## Ansicht und Einstellungen

- **Kartenlayout** zeigt ab 992 Pixel Fensterbreite die Karte neben den Reitern für Einsätze, Gebäude, Chat und Funk. Die Seitenleiste hat drei Breiten. Spielinfos und Client-ID liegen im Ansichtsmenü.
- **Nur Optik** gestaltet die Spielbereiche bei unveränderter Anordnung. **Originalansicht** schaltet die Gestaltung ab. Die Gestaltung der Einsatzfenster lässt sich in beiden aktiven Modi separat abschalten.
- **Einsatzfenster** haben bei ausreichend Platz breitere Fahrzeugspalten. In schmalen Fenstern liegen die Bereiche untereinander. Der Dunkelmodus folgt der Spieleinstellung und unterscheidet in der Einsatzliste eigene Einsätze und Verbandseinsätze.
- **Spielversionen** speichern Modus, Seitenleistenbreite und Einsatzfenster-Option getrennt je Domain, etwa für Leitstellenspiel und MissionChief. Bisherige skriptweite Werte dienen als Ausgangspunkt für jede Domain. Die Beschriftung folgt der Browsersprache auf Deutsch, Englisch oder Niederländisch.

## Datenschutz und Updates

Der Layout-Code bearbeitet vorhandene Seitenelemente und speichert Ansichtsoptionen im Userscript-Speicher. Tampermonkey lädt den Installer und den Layout-Code von GitHub. Bei diesen Abrufen fallen die üblichen Verbindungsdaten beim Hosting-Anbieter an. Der Layout-Code enthält keine Spiel- oder Zugangsdaten und sendet keine Spielerdaten an GitHub.

Der Installer lädt `src/kartenlayout.js` aus einem festen Git-Commit. Tampermonkey prüft die zugehörige SHA-256-Prüfsumme. Für ein Update werden der Code-Commit und danach der Installer mit einer höheren Versionsnummer veröffentlicht. [Tampermonkey-Dokumentation](https://www.tampermonkey.net/documentation.php?locale=en&q=externals)

## Installer bauen

Committe die Änderung an `src/kartenlayout.js`. Verwende die vollständige Commit-ID und eine neue Installer-Versionsnummer.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign COMMIT-ID NEUE-VERSION
```

Committe danach die erzeugte `leitstellenspiel-kartenlayout.user.js` auf `main`.
