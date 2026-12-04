# Kurzer Spieltest vor einer Veröffentlichung

Mit dieser Liste kannst du LSS-Redesign im echten Spiel prüfen, ohne Code zu kennen. Plane für einen ersten Durchgang etwa 10–15 Minuten ein; zusätzliche Browser und Einstellungen brauchen weitere Durchgänge. Hintergrund: [Issue #2](https://github.com/JanSuerth/LSS-Redesign/issues/2).

## Vorbereitung

Nutze die Version, die veröffentlicht werden soll. Lass dir dafür bei Bedarf eine Testversion bereitstellen. Aktiviere nur ein Layout-Skript gleichzeitig. Der optionale Prüfhelfer darf zusätzlich laufen.

Kopiere den Abschnitt „Mein Testbericht“ in das zugehörige GitHub-Issue oder den Änderungsvorschlag (Pull Request). Trage keine Spielernamen, Einsatznummern, Standorte oder vollständigen Spiel-Links ein. Ein Bericht ohne Bilder reicht aus.

## Mein Testbericht

- Datum:
- Spieladresse, nur Domain (zum Beispiel www.leitstellenspiel.de):
- Browser und Version:
- Tampermonkey-Version:
- Layout-Version und Installer-Version (im Menü „Ansicht“):
- Testversion/Stand, falls bekannt (bei Bedarf vom Entwickler ergänzen lassen):
- LSSM v4: aus / an, Version:
- Gerät: Computer / Smartphone / Tablet:
- Fenster: breit / schmal:
- Darstellung: hell / dunkel / automatisch:

Hake eine Zeile nur ab, wenn du sie erfolgreich ausprobiert hast. Schreibe sonst **Problem**, **nicht getestet** oder **hier nicht relevant** mit einer kurzen Erklärung daneben. Eine leere Zeile gilt als nicht getestet.

- [ ] **Übersicht:** Karte, Einsätze, Gebäude, Chat und Funk sind erreichbar. Beim Wechsel der Seitenleiste erscheinen die passenden Inhalte. Auch mit Tab und Pfeiltasten lässt sich die Seitenleiste bedienen.
- [ ] **Karte:** Verschieben und Zoomen funktionieren. Nach Auslagern und Zurückholen wird die Karte wieder richtig angezeigt.
- [ ] **Einsatz:** Ein Einsatz öffnet sich sowohl innerhalb der Spielseite als auch in einem eigenen Fenster. Die gewohnten Knöpfe sind sichtbar und bedienbar. Spielaktionen nur ausführen, wenn du sie wirklich ausführen möchtest.
- [ ] **Countdown und Anforderungen:** Bei einem geplanten Einsatz zählt die noch laufende Zeit weiter. Fahrzeuganforderungen lassen sich auf- und zuklappen. Ohne passenden Einsatz: „hier nicht relevant“ notieren.
- [ ] **Darstellung:** Im breiten und schmalen Fenster bleiben Texte und Knöpfe erreichbar. Hell und Dunkel sind lesbar. Bei „Automatisch“ folgt die Darstellung dem Spiel; auch beim Wechsel der Systemdarstellung prüfen, sofern das Spiel dieser folgt.
- [ ] **Einstellungen:** Betroffene Funktionen aus- und wieder einschalten. Die Originalansicht bleibt nutzbar. Einstellungen bleiben nach Neuladen erhalten und erscheinen auch in einem zweiten offenen Tab derselben Spielseite.
- [ ] **Andere Spielausgabe:** Falls vorhanden, bleiben deren Einstellungen unabhängig. Ohne Zugang: „nicht getestet“ notieren.
- [ ] **LSSM v4:** Den betroffenen Ablauf mit und ohne LSSM prüfen und die Ergebnisse getrennt festhalten. Mit LSSM verdeckt die feststehende Einsatz-Kopfzeile beim Scrollen keine Inhalte.

**Prüfhelfer, falls installiert:** Im Tampermonkey-Menü „LSS-Redesign · Diese Ansicht prüfen“ auswählen. Nach etwa zwei Sekunden erscheinen die Ergebnisse. Unter „Bericht zum Weitergeben“ kannst du den Bericht markieren und kopieren. In einem eingebetteten Einsatz den Menüeintrag des Einsatzfensters verwenden, falls verfügbar; andernfalls einen eigenen Einsatz-Tab prüfen und den eingebetteten Einsatz selbst kontrollieren.

- „In Ordnung“ bestätigt nur die einzelne Beobachtung, nicht den gesamten Spielablauf.
- „Bitte selbst prüfen“ enthält einen Hinweis. Ein beendeter Countdown oder eine ausgelagerte Karte muss kein Fehler sein.
- „Hier nicht relevant“ bedeutet, dass es in dieser Ansicht nichts Entsprechendes zu prüfen gibt.

**Auffälligkeiten:** Was habe ich gemacht? Was sollte passieren? Was ist tatsächlich passiert?

**Nicht getestet / noch offen:**

**Prüfhelfer-Bericht (optional):**

## Vor der Veröffentlichung

Die verantwortliche Person verlinkt die ausgefüllten Berichte im Änderungsvorschlag oder Release-Issue. Für UI-Änderungen sollen die betroffenen Abläufe im echten Spiel geprüft werden, sofern Zugang verfügbar ist. Offene Fehler bei Bedienung, Countdown oder verdeckten Knöpfen zuerst beheben und erneut testen. Wenn kein Realspielzugang verfügbar ist, den Grund, passende Fixture-/Browser-Ergebnisse und alle ungeprüften Kombinationen dokumentieren. Automatische Tests ersetzen den Spieltest nicht, machen aber die verbleibende Unsicherheit nachvollziehbar.

Nach Veröffentlichung zusätzlich prüfen, ob im Spiel die erwartete Layout- und Installer-Version angezeigt wird. Den optionalen Prüfhelfer anschließend deaktivieren.
