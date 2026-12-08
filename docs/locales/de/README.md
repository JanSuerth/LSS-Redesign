# LSS-Redesign

[English](../../../README.md) · [Deutsch](README.md) · [Nederlands](../nl/README.md)

Ein Tampermonkey-Skript für Karte, Einsatzliste und Einsatzfenster in Leitstellenspiel, MissionChief, Meldkamerspel und weiteren Länderfassungen.

## Installation und Updates

1. Installiere [Tampermonkey](https://www.tampermonkey.net/).
2. Öffne den [LSS-Redesign-Installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) und bestätige die Installation.
3. Lade die Spielübersicht neu. Unter **Ansicht** findest du Einstellungen, beide Versionsnummern und **Nach Updates suchen**.

Unter **Ansicht** → **Einstellungen** schaltest du drei Bereiche getrennt: **Redesign** (Farben, Flächen und Effekte der Spielelemente), **Layout** (ordnet Elemente neu an, zum Beispiel **Kartenlayout mit Seitenleiste** ab 992 Pixeln) und **Features** (Zusatzfunktionen wie First Responder). Jeder Bereich hat eigene Schalter. Im Tampermonkey-Menü schaltet **Kartenlayout** alle Bereiche ein, **Nur Optik** behält das Redesign ohne Layout, und **Originalansicht** schaltet alle Bereiche aus. Das Layout folgt dem Farbschema des Spiels und speichert Einstellungen pro Spieladresse.

Layout-Updates kommen signiert von GitHub Pages. Bestätige **Spielseite mit neuem Layout laden**, sobald der Button erscheint. Tampermonkey aktualisiert den Installer separat. Die [Versionshistorie](../../../CHANGELOG.md) führt Layout und Installer getrennt.

Wenn etwas nicht wie erwartet aussieht, hilft die [Fehlerbehebung](fehlerbehebung.md): Spieladresse und Versionen prüfen, nach Updates suchen und das Einsatzfenster mit und ohne LSSM v4 vergleichen.

## Mitwirken

- [Melde einen Fehler oder schlage eine Änderung vor](https://github.com/JanSuerth/LSS-Redesign/issues/new/choose). Deutsch und andere Sprachen sind willkommen. Eine kurze englische Zusammenfassung hilft, wenn sie dir möglich ist.
- Die [offenen Issues](https://github.com/JanSuerth/LSS-Redesign/issues) und der [Beitragsleitfaden](../../../CONTRIBUTING.md) erklären, wie Aufgaben und Pull Requests zusammenhängen.
- In Fehlerberichten hilft der Hostname deiner Spielversion. Nutze Beispieldaten oder schwärze Spielernamen, Einsatzorte, IDs und Zugangsdaten in Screenshots und Logs. [Sicherheitsmeldungen](../../../SECURITY.md)
