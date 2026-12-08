# Fehlerbehebung (Leitstellenspiel)

[Zurück zur Übersicht](README.md)

Diese Schritte helfen, ein Problem einzugrenzen, bevor du es meldest. Sie gelten für Leitstellenspiel (`www.leitstellenspiel.de`) und für die Polizei-Adresse `polizei.leitstellenspiel.de`. Andere Länderfassungen funktionieren genauso, nur die Beschriftungen sind übersetzt.

## 1. Spieladresse prüfen

Sieh in der Adressleiste nach, auf welcher Adresse du spielst, zum Beispiel `www.leitstellenspiel.de` oder `polizei.leitstellenspiel.de`. Beide Adressen sind dasselbe Spiel mit demselben Konto und denselben Fahrzeugen. LSS-Redesign speichert seine Einstellungen aber **pro Adresse**. Wenn etwas nur auf einer Adresse anders aussieht, vergleiche zuerst die Einstellungen dort.

## 2. Versionen ablesen

Öffne in der Seitenleiste **Ansicht** und dann **Info**. Dort stehen zwei getrennte Nummern:

- **Layout-Version**: das Aussehen von Karte, Einsatzliste und Einsatzfenster.
- **Installer-Version**: das Tampermonkey-Skript, das das Layout lädt.

![Ansicht → Info mit Layout- und Installer-Version (Beispieldaten)](fehlerbehebung-info.png)

Gib in einer Meldung immer beide Nummern an. Die aktuellen Versionen stehen in der [Versionshistorie](../../../CHANGELOG.md).

Ist das Fenster schmaler als 992 Pixel, erscheint statt der Seitenleiste das Spiel in seiner normalen Anordnung. **Ansicht** öffnet dann ein Menü, das Einstellungen, Neuigkeiten und Versionen untereinander zeigt.

## 3. Nach Updates suchen

1. Öffne **Ansicht** → **Neuigkeiten** und wähle **Nach Updates suchen**.
2. Erscheint **Spielseite mit neuem Layout laden**, bestätige es. Die Seite lädt neu, und unter **Info** steht die neue Layout-Version.
3. Erscheint **Update in Tampermonkey öffnen**, gibt es einen neuen Installer. Bestätige das Update in Tampermonkey und lade die Spielseite danach neu.

Meldet die Prüfung einen Fehler, lade die Seite neu und versuche es nach ein paar Minuten noch einmal. Das zuletzt geladene Layout bleibt in dieser Zeit aktiv.

## 4. Einsatzfenster vergleichen

So findest du heraus, ob ein Problem vom Layout, vom Spiel oder von einem anderen Skript kommt:

1. **Ohne Layout-Gestaltung:** Schalte unter **Ansicht** → **Einstellungen** den Schalter **Einsatzfenster gestalten** aus und öffne den Einsatz erneut. Ist das Problem weg, liegt es am Layout. Schalte den Schalter danach wieder ein.
2. **Ohne LSSM v4:** Deaktiviere LSS Manager V4 kurz im Tampermonkey-Dashboard und lade die Spielseite neu. Ist das Problem jetzt weg, liegt es am Zusammenspiel beider Skripte. Aktiviere LSSM v4 danach wieder.
3. **Originalansicht:** Schalte unter **Ansicht** → **Einstellungen** die Bereiche **Redesign**, **Layout** und **Features** aus, oder wähle im Tampermonkey-Menü **Ansicht · Originalansicht**. Das stellt die Spielansicht komplett wieder her. Damit prüfst du, ob das Spiel selbst das Verhalten zeigt. Schaltest du die Bereiche einzeln, findest du auch heraus, welcher Bereich das Problem auslöst.

Notiere, in welcher Kombination das Problem auftritt. Diese Angabe hilft am meisten.

## 5. Fehler melden

[Erstelle ein Issue](https://github.com/JanSuerth/LSS-Redesign/issues/new/choose) mit:

- Spieladresse, Browser und Farbschema (hell, dunkel oder automatisch),
- Layout- und Installer-Version,
- ob LSSM v4 aktiv war und das Ergebnis aus Schritt 4,
- einem Screenshot, wenn möglich.

Schwärze in Screenshots Spielernamen, Einsatzorte, Einsatz- und Fahrzeug-IDs sowie alles, was zu deinem Konto führt. Teile nie Passwörter, Cookies oder Tokens.
