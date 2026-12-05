# LSS-Redesign

[English](../../../README.md) · [Deutsch](README.md) · [Nederlands](../nl/README.md)

Ein Tampermonkey-Skript für Karte, Einsatzliste und Einsatzfenster in Leitstellenspiel, MissionChief, Meldkamerspel und weiteren Länderfassungen.

## Installation und Updates

1. Installiere [Tampermonkey](https://www.tampermonkey.net/).
2. Öffne den [LSS-Redesign-Installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) und bestätige die Installation.
3. Lade die Spielübersicht neu. Unter **Ansicht** findest du Einstellungen, beide Versionsnummern und **Nach Updates suchen**.

**Kartenlayout** zeigt ab 992 Pixeln Karte und Seitenleiste nebeneinander. **Nur Optik** gestaltet die vorhandene Anordnung, und **Originalansicht** stellt die Spielansicht wieder her. Einsatzkarten, Spielbuttons und Teile des Einsatzfensters lassen sich einzeln umschalten. Das Layout folgt dem Farbschema des Spiels und speichert Einstellungen pro Spieladresse.

Layout-Updates kommen signiert von GitHub Pages. Bestätige **Spielseite mit neuem Layout laden**, sobald der Button erscheint. Tampermonkey aktualisiert den Installer separat. Die [Versionshistorie](../../../CHANGELOG.md) führt Layout und Installer getrennt.

## Layout-Version auswählen

Unter **Ansicht → Layout-Version** kannst du **Automatisch – neueste Version** oder eine geprüfte ältere Version wählen. **Übernehmen und neu laden** speichert die Auswahl für diese Spieladresse. Eine feste Version bleibt auch nach Installer-Updates ausgewählt. Zunächst stehen 1.8.4 und 1.8.5 zur Verfügung.

Die Anzeige unterscheidet gespeicherte Auswahl und tatsächlich aktive Version. Bei einem Ladefehler läuft die mitgelieferte Version. Über **Tampermonkey → LSS-Redesign · Layout-Version** erreichst du die Auswahl auch ohne Ansichtsmenü. Bereits offene Einsatzfenster wechseln erst beim nächsten Laden. [Details und Wiederherstellung (Englisch)](../../version-selection.md)

## Mitwirken

- [Melde einen Fehler oder schlage eine Änderung vor](https://github.com/JanSuerth/LSS-Redesign/issues/new/choose). Deutsch und andere Sprachen sind willkommen. Eine kurze englische Zusammenfassung hilft, wenn sie dir möglich ist.
- Die [offenen Issues](https://github.com/JanSuerth/LSS-Redesign/issues) und der [Beitragsleitfaden](../../../CONTRIBUTING.md) erklären, wie Aufgaben und Pull Requests zusammenhängen.
- In Fehlerberichten hilft der Hostname deiner Spielversion. Nutze Beispieldaten oder schwärze Spielernamen, Einsatzorte, IDs und Zugangsdaten in Screenshots und Logs. [Sicherheitsmeldungen](../../../SECURITY.md)
