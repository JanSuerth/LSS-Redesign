# LSS-Redesign

[English](../../../README.md) · [Deutsch](README.md) · [Nederlands](../nl/README.md)

Ein Tampermonkey-Skript für Karte, Einsatzliste und Einsatzfenster in Leitstellenspiel, MissionChief, Meldkamerspel und weiteren Länderfassungen.

## Installation und Updates

Installiere [Tampermonkey](https://www.tampermonkey.net/). Wähle einen Installer, bestätige die Installation in Tampermonkey und lade das Spiel neu.

- [Stable](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) installiert derzeit v1. Bei aktivierten automatischen Updates bietet Tampermonkey die erste stabile v2 hier an. Bestätige das Update, falls du dazu aufgefordert wirst.
- [Beta](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/lss-redesign-beta.user.js) ersetzt v1 durch die v2-Vorabversion. Tampermonkey zeigt **LSS-Redesign (Beta)** an. Falls der Link während der Veröffentlichung noch fehlt, findest du das Skript auf der [Beta-Release-Seite](https://github.com/JanSuerth/LSS-Redesign/releases/tag/beta).

v2 übernimmt keine Einstellungen aus v1. Beim ersten Start braucht v2 eine Verbindung zu GitHub. Scheitert der Download, öffnet sich das Spiel ohne Redesign.

Für automatische Installer-Updates nutzt Tampermonkey die Installationsadresse. Unter **LSSR → Redesign → Update-Kanal** wählst du in v2 die signierten Module für alle Länderfassungen ab dem nächsten Seitenaufruf. Die Installationsadresse bleibt gleich. Solange v2 Stable fehlt, bleibt die Beta aktiv.

**Du nutzt schon die Beta?** Bei 2.0.3 oder 2.0.4 importiere den dauerhaften Beta-Link einmal neu, um Installer-Updates zu aktivieren. Bei 2.0.2 sichere zuerst deine Einstellungen je Länderfassung und deaktiviere **LSS-Redesign v2**. Importiere den neuen Installer und stelle die Sicherungen wieder her.

## Einstellungen und Updates in v1

Unter **Ansicht** → **Einstellungen** schaltest du drei Bereiche getrennt: **Redesign** (Farben, Flächen und Effekte der Spielelemente), **Layout** (ordnet Elemente neu an, zum Beispiel **Kartenlayout mit Seitenleiste** ab 992 Pixeln) und **Features** (Zusatzfunktionen wie First Responder). Jeder Bereich hat eigene Schalter. Im Tampermonkey-Menü schaltet **Kartenlayout** alle Bereiche ein, **Nur Optik** behält das Redesign ohne Layout, und **Originalansicht** schaltet alle Bereiche aus. Das Layout folgt dem Farbschema des Spiels und speichert Einstellungen pro Spieladresse.

Layout-Updates kommen signiert von GitHub Pages. Bestätige **Spielseite mit neuem Layout laden**, sobald der Button erscheint. Tampermonkey aktualisiert den Installer separat. Die [Versionshistorie](../../../CHANGELOG.md) führt Layout und Installer getrennt.

Wenn etwas nicht wie erwartet aussieht, hilft die [Fehlerbehebung](fehlerbehebung.md): Spieladresse und Versionen prüfen, nach Updates suchen und das Einsatzfenster mit und ohne LSSM v4 vergleichen.

## Mitwirken

- [Melde einen Fehler oder schlage eine Änderung vor](https://github.com/JanSuerth/LSS-Redesign/issues/new/choose). Deutsch und andere Sprachen sind willkommen. Eine kurze englische Zusammenfassung hilft, wenn sie dir möglich ist.
- Die [offenen Issues](https://github.com/JanSuerth/LSS-Redesign/issues) und der [Beitragsleitfaden](../../../CONTRIBUTING.md) erklären, wie Aufgaben und Pull Requests zusammenhängen.
- In Fehlerberichten hilft der Hostname deiner Spielversion. Nutze Beispieldaten oder schwärze Spielernamen, Einsatzorte, IDs und Zugangsdaten in Screenshots und Logs. [Sicherheitsmeldungen](../../../SECURITY.md)
