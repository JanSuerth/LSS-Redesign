# LSS-Redesign

Ein anpassbares Kartenlayout und übersichtlichere Einsatzfenster für Leitstellenspiel, MissionChief und Meldkamerspel.

## Installation

1. Installiere [Tampermonkey](https://www.tampermonkey.net/).
2. Öffne den [LSS-Redesign-Installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) und installiere ihn in Tampermonkey. Wenn du noch die ältere Einzeldatei nutzt, ersetze den Inhalt des vorhandenen Tampermonkey-Eintrags durch den Installer, damit deine Einstellungen erhalten bleiben.
3. Lade die Spielübersicht neu. Unter **Ansicht** kannst du das Layout einstellen.

Wenn im Spiel unter **Ansicht** nur **Version 1.7.0** steht, läuft noch das mitgelieferte Layout des alten Installers. Tampermonkey übernimmt die Umstellung bei seiner nächsten Skriptaktualisierung. Über den Installationslink in Schritt 2 kannst du das Update sofort auslösen.

Wenn ein neues Paket verfügbar ist, erscheint in der Spielübersicht der Hinweis **Update verfügbar**. Öffne den Link im Hinweis, bestätige das Update in Tampermonkey und lade die Spielseite neu. Unter **Ansicht → Nach Updates suchen** kannst du den Stand jederzeit manuell prüfen oder einen bereits gefundenen Hinweis erneut öffnen.

## Ansicht und Einstellungen

- **Kartenlayout** zeigt ab 992 Pixel Fensterbreite die Karte neben den Reitern für Einsätze, Gebäude, Chat und Funk. Die Seitenleiste hat drei Breiten. Spielinfos und Client-ID liegen im Ansichtsmenü.
- **Nur Optik** gestaltet die Spielbereiche bei unveränderter Anordnung. **Originalansicht** schaltet die Gestaltung ab. Die Gestaltung der Einsatzfenster lässt sich in beiden aktiven Modi separat abschalten.
- **Einsatzfenster** haben bei ausreichend Platz breitere Fahrzeugspalten. In schmalen Fenstern liegen die Bereiche untereinander. Im Dunkelmodus bleiben eigene Einsätze und Verbandseinsätze in der Einsatzliste unterscheidbar.
- **Farbschema** folgt der Spieleinstellung **Hell**, **Dunkel** oder **Automatisch**. Bei **Automatisch** wertet das Spiel das Systemfarbschema aus. Das Redesign übernimmt das angezeigte Farbschema direkt von der Spielseite.
- **Spielversionen** speichern Modus, Seitenleistenbreite und Einsatzfenster-Option getrennt je Domain, etwa für Leitstellenspiel und MissionChief. Bisherige skriptweite Werte dienen als Ausgangspunkt für jede Domain. Die Beschriftung folgt der Browsersprache auf Deutsch, Englisch oder Niederländisch.
- Unten im Menü **Ansicht** stehen die geladene **Layout-Version** und die Version des installierten **Tampermonkey-Installers**.

## Changelog

### Layout

#### 1.7.4

- Die Spielübersicht meldet verfügbare Updates und bietet einen direkten Installationslink.
- Unter **Ansicht** lässt sich die Updateprüfung auch manuell starten.

#### 1.7.3

- Einsatzkarten sowie ihre Filter- und Aktionsbuttons haben mehr Innenabstand. Lange Einsatznamen können umbrechen.
- Das Ansichtsmenü zeigt die Layout- und Installer-Version getrennt an.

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

#### 1.7.2

- Der Installer ermöglicht der Layout-Oberfläche einen anonymen Abruf des öffentlichen Pakets für den Update-Hinweis. Das Installieren und Prüfen des Layout-Codes übernimmt weiterhin Tampermonkey.

#### 1.7.1

- Tampermonkey prüft und lädt das GitHub-Layout über seinen eingebauten Update-Mechanismus. Das funktioniert auch bei Browser-Einstellungen, die das Ausführen nachgeladenen Codes durch den Installer blockieren.
- Die technische Paketversion (`@version`) erlaubt automatische Layout-Updates. Bei einem normalen Layout-Update ändert sich nur das Paket, der Installer-Code und seine im Spiel angezeigte Versionsnummer bleiben gleich.

#### 1.7.0

- Ein eigener Updatekanal lädt und prüft neue Layout-Versionen von GitHub. Der Installer behält bei diesen Updates seine Versionsnummer.
- Bei einem fehlgeschlagenen Abruf startet die letzte gültige gespeicherte Layout-Version oder die mitgelieferte Fassung.

#### 1.5.0 und 1.6.0

- Der Installer verwies jeweils auf einen festen Layout-Commit. Tampermonkey aktualisierte bei einem Layout-Update den gesamten Skripteintrag.

#### 1.4.1

- Erste GitHub-Veröffentlichung mit einem Tampermonkey-Installer für Updates.

## Datenschutz und Updates

Der Layout-Code bearbeitet vorhandene Seitenelemente und merkt sich die Ansichtsoptionen und die zuletzt angezeigte Changelog-Version im Userscript-Speicher. Tampermonkey bezieht das Skriptpaket und dessen Layout-Datei von GitHub. Bei diesen Abrufen fallen die üblichen Verbindungsdaten beim Hosting-Anbieter an.

Tampermonkey prüft Updates im eingestellten Intervall. Das Paket verweist über `@require` auf einen festen Git-Commit und enthält die SHA-256-Prüfsumme des Layout-Codes. Die sichtbare Spielübersicht prüft zusätzlich beim Öffnen oder Wiederanzeigen des Tabs die Versionsnummer des öffentlichen Pakets. Automatische Prüfungen sind auf einen Abruf pro 30 Minuten begrenzt. Der Abruf läuft im Hintergrund, ohne Spielerdaten oder Cookies zu senden.

## Layout veröffentlichen

Erhöhe `releaseVersion` in `src/kartenlayout.js` und ergänze die Änderung in der Liste `releases` sowie im Layout-Changelog dieser README. Committe beide Dateien und erzeuge das Paket aus diesem Commit. Wähle eine Paketversion, die höher ist als der letzte `@version`-Eintrag.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign VOLLSTÄNDIGER-COMMIT PAKET-VERSION
```

Committe `leitstellenspiel-kartenlayout.user.js` und `release.json` und veröffentliche beide Commits gemeinsam auf `main`. Die Release-Datei versorgt bereits installierte Fassungen mit dem älteren Updatekanal.

## Installer aktualisieren

Wenn sich der Installer-Code oder seine Berechtigungen ändern, erhöhe die **Installer-Version** am Ende von `installer.user.js.in` und ergänze das Installer-Changelog. Baue anschließend wie oben ein Paket mit höherem `@version`-Eintrag. Dafür kannst du den zuletzt veröffentlichten Layout-Commit verwenden.
