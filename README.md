# LSS-Redesign

Ein anpassbares Kartenlayout und übersichtlichere Einsatzfenster für Leitstellenspiel, MissionChief und Meldkamerspel.

## Installation

1. Installiere [Tampermonkey](https://www.tampermonkey.net/).
2. Öffne den [LSS-Redesign-Installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) und installiere ihn in Tampermonkey. Wenn du das Kartenlayout schon als Userscript hast, kannst du den Inhalt im vorhandenen Tampermonkey-Eintrag durch den Installer ersetzen. Er verwendet zur Zuordnung den Namen „Leitstellenspiel – Kartenlayout“ und den Namensraum `lss-kartenlayout`.
3. Lade die Spielübersicht neu. Das Kartenlayout ist im Standardlayout ab 992 Pixel Fensterbreite verfügbar. Unter **Ansicht** findest du die Darstellungsmodi, die Breite der Seitenleiste und die Gestaltung der Einsatzfenster.

## Funktionen

- Karte neben den Reitern für Einsätze, Gebäude, Chat und Funk.
- Drei speicherbare Breiten für die Seitenleiste.
- Spielinfos und der vorhandene Client-ID-Bereich im Ansichtsmenü.
- Überarbeitete Einsatzfenster im Hell- und Dunkelmodus des Spiels.
- Deutsche, englische oder niederländische Beschriftung nach Browsersprache.

## Datenschutz und Updates

Der Layout-Code bearbeitet vorhandene Seitenelemente und speichert Ansichtsoptionen im Userscript-Speicher. Tampermonkey lädt den Installer und den Layout-Code von GitHub. Bei diesen Abrufen fallen die üblichen Verbindungsdaten beim Hosting-Anbieter an. Der Layout-Code enthält keine Spiel- oder Zugangsdaten und sendet keine Spielerdaten an GitHub.

Der Installer lädt `src/kartenlayout.js` aus einem festen Git-Commit. Tampermonkey prüft die zugehörige SHA-256-Prüfsumme. Für ein Update werden der Code-Commit und danach der Installer mit einer höheren Versionsnummer veröffentlicht. [Tampermonkey-Dokumentation](https://www.tampermonkey.net/documentation.php?locale=en&q=externals)

## Installer bauen

Committe die Änderung an `src/kartenlayout.js`. Verwende die vollständige Commit-ID und eine neue Installer-Versionsnummer.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign COMMIT-ID NEUE-VERSION
```

Committe danach die erzeugte `leitstellenspiel-kartenlayout.user.js` auf `main`.
