# LSS-Redesign

Ein anpassbares Kartenlayout und übersichtlichere Einsatzfenster für Leitstellenspiel, MissionChief und Meldkamerspel.

## Installation

1. Installiere [Tampermonkey](https://www.tampermonkey.net/).
2. Öffne den [LSS-Redesign-Installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) und installiere ihn in Tampermonkey. Wenn du noch die ältere Einzeldatei nutzt, ersetze den Inhalt des vorhandenen Tampermonkey-Eintrags durch den Installer, damit deine Einstellungen erhalten bleiben.
3. Lade die Spielübersicht neu. Unter **Ansicht** kannst du das Layout einstellen.

Wenn im Spiel unter **Ansicht** nur **Version 1.7.0** steht, läuft noch das mitgelieferte Layout des alten Installers. Tampermonkey übernimmt die Umstellung bei seiner nächsten Skriptaktualisierung. Über den Installationslink in Schritt 2 kannst du das Update sofort auslösen.

Wenn ein neues Paket verfügbar ist, erscheint in der Spielübersicht der Hinweis **Update verfügbar**. Öffne den Link im Hinweis, bestätige das Update in Tampermonkey und lade die Spielseite neu. Unter **Ansicht → Nach Updates suchen** kannst du den Stand jederzeit manuell prüfen oder einen bereits gefundenen Hinweis erneut öffnen.

Neue Layout-Versionen werden über GitHub Pages ausgeliefert. Beim ersten Start ist das mitgelieferte Layout sofort verfügbar, während die erste Versionsprüfung im Hintergrund läuft. Eine geprüfte Pages-Version kann beim nächsten Seitenaufruf starten.

## Ansicht und Einstellungen

- **Kartenlayout** zeigt ab 992 Pixel Fensterbreite die Karte neben den Reitern für Einsätze, Gebäude, Chat und Funk. Die Seitenleiste hat drei Breiten. Spielinfos und Client-ID liegen im Ansichtsmenü.
- **Nur Optik** gestaltet die Spielbereiche bei unveränderter Anordnung. **Originalansicht** schaltet die Gestaltung ab. Die Gestaltung der Einsatzfenster lässt sich in beiden aktiven Modi separat abschalten.
- **Einsatzfenster** zeigen ab 1.080 Pixeln Fensterbreite AAO und Fahrzeugliste nebeneinander. In schmalen Fenstern liegen die Bereiche untereinander. Im Dunkelmodus bleiben eigene Einsätze und Verbandseinsätze in der Einsatzliste unterscheidbar.
- **Farbschema** folgt der Spieleinstellung **Hell**, **Dunkel** oder **Automatisch**. Bei **Automatisch** wertet das Spiel das Systemfarbschema aus. Das Redesign übernimmt das angezeigte Farbschema direkt von der Spielseite.
- **Spielversionen** speichern Modus, Seitenleistenbreite und Einsatzfenster-Option getrennt je Domain, etwa für Leitstellenspiel und MissionChief. Bisherige skriptweite Werte dienen als Ausgangspunkt für jede Domain. Die Beschriftung folgt der Browsersprache auf Deutsch, Englisch oder Niederländisch.
- Unten im Menü **Ansicht** stehen die geladene **Layout-Version** und die Version des installierten **Tampermonkey-Installers**.

## Changelog

### Layout

#### 1.8.1

- Kontrastreichere Infohinweise und Fahrzeugdetails im Dunkelmodus des Einsatzfensters.
- AAO und Fahrzeugliste stehen ab 1.080 Pixeln Fensterbreite nebeneinander.

#### 1.8.0

- Das Layout kann als signiertes Modul von GitHub Pages gestartet und unabhängig vom Installer veröffentlicht werden.
- Die bestehenden Ansichtsoptionen und das Changelog werden weiterhin im Tampermonkey-Speicher geführt.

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

#### 1.8.0

- Der Installer prüft eine signierte Freigabedatei und lädt die referenzierte Moduldatei mit SHA-256-Integritätsprüfung.
- Bei einem blockierten Abruf, fehlender Freigabe oder Zeitüberschreitung startet das mitgelieferte Layout.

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

Der Layout-Code bearbeitet vorhandene Seitenelemente und merkt sich die Ansichtsoptionen und die zuletzt angezeigte Changelog-Version im Userscript-Speicher. Das Pages-Modul erhält über eine begrenzte Schnittstelle Zugriff auf diese Ansichtsoptionen, die Ansichtsmenüs und die Updateprüfung an einer festen öffentlichen URL. Bei den Abrufen von GitHub und GitHub Pages fallen die üblichen Verbindungsdaten beim Hosting-Anbieter an. Das Modul wird ohne Cookies oder die vollständige Spieladresse als Referrer abgerufen.

Der Installer prüft beim Öffnen oder Wiederanzeigen eines Spieltabs höchstens alle 15 Minuten, ob eine neuere signierte Layout-Version verfügbar ist. Die Moduladresse enthält den SHA-256-Hash und kann vom Browser im Cache gehalten werden. Für Installer-Updates prüft Tampermonkey weiterhin das Skriptpaket. Die Spielübersicht bietet dafür eine zusätzliche Prüfung als Hinweis an.

## Layout veröffentlichen

Erhöhe `releaseVersion` in `src/kartenlayout.js` und ergänze die Änderungen im Layout und in der README. Committe den Quellstand und baue das signierte Modul aus diesem Commit.

```sh
LSS_REDESIGN_SIGNING_KEY_FILE=/pfad/zum/privaten-schluessel.pem \
  node scripts/build-pages.mjs VOLLSTÄNDIGER-COMMIT
```

Committe die neu erzeugte Datei in `docs/layouts/` und `docs/layout-release.json` gemeinsam auf `main`. GitHub Pages veröffentlicht beide Dateien aus `/docs`. Verwahre den privaten Schlüssel außerhalb des Repositorys. Der öffentliche Schlüssel in `pages-public-key.json` gehört zum Installer. Bereits veröffentlichte Moduldateien bleiben über ihre festen Adressen abrufbar.

## Installer aktualisieren

Wenn sich der Installer-Code oder seine Berechtigungen ändern, erhöhe `installerVersion` in `installer.user.js.in` und ergänze das Installer-Changelog. Baue anschließend ein Paket mit höherem `@version`-Eintrag. Der angegebene Layout-Commit dient als mitgelieferte Fassung.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign VOLLSTÄNDIGER-COMMIT PAKET-VERSION
```

Committe das erzeugte `leitstellenspiel-kartenlayout.user.js` und `release.json`. Die Release-Datei versorgt ältere Installer mit ihrem bisherigen Updatekanal.
