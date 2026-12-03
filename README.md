<img align="left" src="docs/icon.png" width="64" height="64" alt="LSS-Redesign-Symbol">

# LSS-Redesign

Karte, Einsatzliste und Einsatzfenster für Leitstellenspiel, MissionChief, Meldkamerspel und weitere Länderfassungen.

## Installation

1. Installiere [Tampermonkey](https://www.tampermonkey.net/).
2. Öffne den [LSS-Redesign-Installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) und bestätige die Installation.
3. Lade die Spielübersicht neu. Das Menü **Ansicht** enthält die Optionen und Versionsangaben.

## Funktionen

| Option | Verhalten |
|---|---|
| **Kartenlayout** | Karte mit einer Seitenleiste für Einsätze, Gebäude, Chat und Funk. Ab 992 Pixeln Fensterbreite verfügbar. |
| **Nur Optik** | Überarbeitet Farben und Abstände bei der Anordnung des Spiels. |
| **Originalansicht** | Zeigt die Oberfläche des Spiels. |
| **Einsatzfenster gestalten** | Beginn, Dauer und Verdienst vorgeplanter Einsätze stehen im Kopf auf einer Höhe mit dem Einsatzstatus. Der Fahrzeugbedarf lässt sich darunter aufklappen. Ab 1.080 Pixeln stehen AAO und Fahrzeugliste nebeneinander. |

Das Farbschema folgt der Spieleinstellung **Hell**, **Dunkel** oder **Automatisch**. Bei **Automatisch** nutzt das Spiel das Systemfarbschema. Ansichtsoptionen werden pro Spieladresse gespeichert. Das Menü nutzt je nach Browsersprache Deutsch, Englisch oder Niederländisch.

Mit **Installer 1.8.3** lassen sich unter **Ansicht** Einsatzkarten und Spielbuttons einzeln gestalten. Unter **Einsatzfenster** schaltest du Eckdaten im Kopf, den einklappbaren Fahrzeugbedarf und die Anordnung von AAO und Fahrzeugliste separat um. Die Änderungen werden auch in bereits geöffneten Einsatzfenstern übernommen.

## Spielversionen

Der Installer deckt die 38 Spieladressen des [LSSM-v4-Installers](https://v4.lss-manager.de/lssm-v4.user.js) ab, darunter 14 Polizei-Varianten. Die 24 Länderfassungen umfassen Australien, Brasilien, Dänemark, Deutschland, Finnland, Frankreich, Italien, Japan, Korea, Niederlande, Norwegen, Polen, Portugal, Rumänien, Russland, Schweden, Slowakei, Spanien, Spanisch-Amerika, Tschechien, Türkei, Ukraine, Vereinigtes Königreich und USA.

Vorgeplante Einsätze übernehmen die Beschriftungen aus dem Spiel. Die Übersicht setzt das gemeinsame Seitenformat für Countdown, Dauer und Verdienst voraus.

## Updates

- **Layout.** Signierte Releases kommen über GitHub Pages. Der Installer prüft beim Öffnen oder Wiederanzeigen des Spieltabs im Hintergrund höchstens alle fünf Minuten. Sobald das neue Layout bereit ist, erscheint ein Hinweis zum Neuladen.
- **Sofort prüfen.** Wähle **Ansicht → Nach Updates suchen**, um direkt nach einem Layout- und Installer-Update zu suchen. Wenn ein Layout bereitsteht, wähle **Spielseite mit neuem Layout laden**.
- **Installer.** Tampermonkey aktualisiert den Installer über seinen eigenen Update-Mechanismus. Du kannst das Paket auch direkt über den Installationslink öffnen.
- **Versionsanzeige.** Unter **Ansicht** siehst du die geladene Layout-Version, die Installer-Version und die Layout-Quelle. **Mitgelieferte Fassung** bedeutet, dass das Layout aus dem Installer gestartet ist. Das kann beim ersten Start oder bei einem fehlgeschlagenen Pages-Abruf vorkommen.

## Changelog

### Layout

#### 1.8.5

- Die Statusleiste und die Eckdaten vorgeplanter Einsätze stehen im breiten Einsatzfenster auf einer Höhe.
- Fünf eigene Schalter für Einsatzkarten, Spielbuttons, Eckdaten, Fahrzeugbedarf und Spalten.

#### 1.8.4

- Countdown, Dauer und Verdienst stehen im Einsatzkopf beim Namen. Der aufklappbare Fahrzeugbedarf scrollt im Einsatzfenster mit.
- Die Übersicht übernimmt die Beschriftungen vorgeplanter Einsätze aus der jeweiligen Spielversion.

#### 1.8.3

- Countdown, Dauer und Verdienst vorgeplanter Einsätze stehen direkt unter dem Einsatzkopf.
- Der Fahrzeugbedarf ist aufklappbar. Die Übersicht folgt dem Farbschema des Spiels und scrollt auch bei einem fixierten LSSM-v4-Einsatzkopf mit.

#### 1.8.2

- **Nach Updates suchen** prüft auch den Layout-Stand. Ein bestätigtes Update bietet einen Button zum Neuladen.
- **Ansicht** zeigt die Layout-Quelle.

#### 1.8.1

- Kontrastreichere Infohinweise und Fahrzeugdetails im Dunkelmodus des Einsatzfensters.
- AAO und Fahrzeugliste stehen ab 1.080 Pixeln Fensterbreite nebeneinander.

<details>
<summary>Frühere Layout-Versionen</summary>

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

</details>

### Tampermonkey-Installer

#### 1.8.3

- Speichert die fünf neuen Schalter je Spieladresse und gibt Änderungen an offene Einsatzfenster weiter.

#### 1.8.2

- Der Installer nutzt die 38 aktuellen Spieladressen aus LSSM v4, einschließlich der Polizei-Varianten.

#### 1.8.1

- Kürzeres Intervall für die Hintergrundprüfung und ein frischer Abruf bei manueller Prüfung.
- Projektsymbol für die Tampermonkey-Übersicht.

<details>
<summary>Frühere Installer-Versionen</summary>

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

</details>

## Datenschutz

Das Layout verwendet die vorhandenen Seitenelemente und speichert Ansichtsoptionen in Tampermonkey. Der Installer und das Modul werden über GitHub bezogen. Beim Modulabruf werden weder Spiel-Cookies noch die vollständige Spieladresse als Referrer mitgesendet.

## Veröffentlichung

<details>
<summary>Build- und Release-Schritte</summary>

### Layout veröffentlichen

Erhöhe `releaseVersion` in `src/kartenlayout.js` und ergänze die Änderungen im Layout und in der README. Committe den Quellstand und baue das signierte Modul aus diesem Commit.

```sh
LSS_REDESIGN_SIGNING_KEY_FILE=/pfad/zum/privaten-schluessel.pem \
  node scripts/build-pages.mjs VOLLSTÄNDIGER-COMMIT
```

Committe die neu erzeugte Datei in `docs/layouts/` und `docs/layout-release.json` gemeinsam auf `main`. GitHub Pages veröffentlicht beide Dateien aus `/docs`. Verwahre den privaten Schlüssel außerhalb des Repositorys. Der öffentliche Schlüssel in `pages-public-key.json` gehört zum Installer. Bereits veröffentlichte Moduldateien bleiben über ihre festen Adressen abrufbar.

### Installer aktualisieren

Wenn sich der Installer-Code oder seine Berechtigungen ändern, erhöhe `installerVersion` in `installer.user.js.in` und ergänze das Installer-Changelog. Baue anschließend ein Paket mit höherem `@version`-Eintrag. Der angegebene Layout-Commit dient als mitgelieferte Fassung.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign VOLLSTÄNDIGER-COMMIT PAKET-VERSION
```

Committe das erzeugte `leitstellenspiel-kartenlayout.user.js` und `release.json`. Die Release-Datei versorgt ältere Installer mit ihrem bisherigen Updatekanal.

</details>
