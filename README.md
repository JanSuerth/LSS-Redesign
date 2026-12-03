# LSS-Redesign

Ein anpassbares Kartenlayout und übersichtlichere Einsatzfenster für Leitstellenspiel, MissionChief und Meldkamerspel.

## Installation

1. Installiere [Tampermonkey](https://www.tampermonkey.net/).
2. Öffne den [LSS-Redesign-Installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) und installiere ihn in Tampermonkey. Wenn du noch die ältere Einzeldatei nutzt, ersetze den Inhalt des vorhandenen Tampermonkey-Eintrags durch den Installer, damit deine Einstellungen erhalten bleiben.
3. Lade die Spielübersicht neu. Unter **Ansicht** kannst du das Layout einstellen.

Wenn dein alter Installer noch auf Version 1.6.0 oder früher steht, übernimmt Tampermonkey die Umstellung bei seiner nächsten Skriptaktualisierung. Du kannst dieselbe Aktualisierung auch über den Installationslink auslösen.

## Ansicht und Einstellungen

- **Kartenlayout** zeigt ab 992 Pixel Fensterbreite die Karte neben den Reitern für Einsätze, Gebäude, Chat und Funk. Die Seitenleiste hat drei Breiten. Spielinfos und Client-ID liegen im Ansichtsmenü.
- **Nur Optik** gestaltet die Spielbereiche bei unveränderter Anordnung. **Originalansicht** schaltet die Gestaltung ab. Die Gestaltung der Einsatzfenster lässt sich in beiden aktiven Modi separat abschalten.
- **Einsatzfenster** haben bei ausreichend Platz breitere Fahrzeugspalten. In schmalen Fenstern liegen die Bereiche untereinander. Im Dunkelmodus bleiben eigene Einsätze und Verbandseinsätze in der Einsatzliste unterscheidbar.
- **Farbschema** folgt der Spieleinstellung **Hell**, **Dunkel** oder **Automatisch**. Bei **Automatisch** wertet das Spiel das Systemfarbschema aus. Das Redesign übernimmt das angezeigte Farbschema direkt von der Spielseite.
- **Spielversionen** speichern Modus, Seitenleistenbreite und Einsatzfenster-Option getrennt je Domain, etwa für Leitstellenspiel und MissionChief. Bisherige skriptweite Werte dienen als Ausgangspunkt für jede Domain. Die Beschriftung folgt der Browsersprache auf Deutsch, Englisch oder Niederländisch.
- Unten im Menü **Ansicht** stehen die geladene **Layout-Version** und die Version des installierten **Tampermonkey-Installers**.

## Changelog

### Layout

#### 1.7.2

- Das Ansichtsmenü zeigt die geladene Layout-Version und die installierte Installer-Version in zwei Zeilen.

#### 1.7.1

- Die Gestaltung folgt dem im Spiel angezeigten Farbschema. Die dunklen Kopfzeilen im Fenstermodus sind davon unabhängig.
- Ein Farbwechsel berechnet das Kartenlayout nicht mehr neu.

#### 1.7.0

- Das Ansichtsmenü zeigt die geladene Layout-Version.

#### 1.6.0

- Das Changelog erscheint beim ersten Öffnen der Spielübersicht nach dem Update einmal pro Spieladresse. Du kannst direkt weiterspielen oder den Hinweis mit **Schließen** ausblenden.
- Unter **Ansicht → Changelog** kannst du den Hinweis und die Einträge früherer Versionen jederzeit öffnen.

#### 1.5.0

- Ansichtsmodus, Seitenleistenbreite und Einsatzfenster-Optik werden je Spieladresse gespeichert.
- Überarbeitete Buttons, breitere Fahrzeuglisten und besser lesbare Einsatzkarten im Dunkelmodus.

### Tampermonkey-Installer

#### 1.7.0

- Ein eigener Updatekanal lädt und prüft neue Layout-Versionen von GitHub. Der Installer behält bei diesen Updates seine Versionsnummer.
- Bei einem fehlgeschlagenen Abruf startet die letzte gültige gespeicherte Layout-Version oder die mitgelieferte Fassung.

#### 1.5.0 und 1.6.0

- Der Installer verwies jeweils auf einen festen Layout-Commit. Tampermonkey aktualisierte bei einem Layout-Update den gesamten Skripteintrag.

#### 1.4.1

- Erste GitHub-Veröffentlichung mit einem Tampermonkey-Installer für Updates.

## Datenschutz und Updates

Der Layout-Code bearbeitet vorhandene Seitenelemente und merkt sich die Ansichtsoptionen und die zuletzt angezeigte Changelog-Version im Userscript-Speicher. Der Installer ruft die öffentliche Release-Datei und bei Bedarf den Layout-Code von GitHub ab. Die Layout-Abrufe laufen ohne Cookies und ohne Spielerdaten. Dabei fallen die üblichen Verbindungsdaten beim Hosting-Anbieter an.

Beim Öffnen oder Neuladen einer Spielübersicht oder eines Einsatzfensters prüft der Installer höchstens alle 15 Minuten, ob eine neuere Layout-Version verfügbar ist. `release.json` verweist auf einen festen Git-Commit und enthält die SHA-256-Prüfsumme. Bei einem fehlgeschlagenen Abruf oder einer ungültigen Prüfsumme nutzt der Installer die letzte gültige Fassung aus dem lokalen Speicher oder die fest hinterlegte Fassung. Wenn die Browser- oder Tampermonkey-Einstellungen das Ausführen nachgeladenen Codes blockieren, startet ebenfalls die fest hinterlegte Fassung.

## Layout veröffentlichen

Erhöhe `releaseVersion` in `src/kartenlayout.js` und ergänze die Änderung in der Liste `releases` sowie im Layout-Changelog dieser README. Committe beide Dateien und erzeuge aus diesem Commit die Release-Datei.

```sh
node scripts/build-installer.mjs --release VOLLSTÄNDIGER-COMMIT
```

Committe `release.json` und veröffentliche beide Commits gemeinsam auf `main`.

## Installer aktualisieren

Wenn sich der Installer oder seine Berechtigungen ändern, baue ihn mit einer höheren **Installer-Version**. Der angegebene Layout-Commit dient als fest hinterlegte Fassung für den Start ohne Netzwerk.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign VOLLSTÄNDIGER-COMMIT INSTALLER-VERSION
```

Ergänze die Änderung im Installer-Changelog dieser README und committe die README und die erzeugte `leitstellenspiel-kartenlayout.user.js` auf `main`.
