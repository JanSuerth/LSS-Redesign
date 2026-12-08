    // Neueste Version zuerst. Die Versionsnummer bestimmt, ob der Hinweis erneut erscheint.
    const releases = [
        {
            version: releaseVersion,
            de: [
                'Das SimModus-Einsatzfenster zeigt Einsatztyp und Erweiterung, durchschnittliche Credits (bei einer Credits-Aktion mit Faktor), mögliche Patienten, eventuell benötigte Fahrzeuge, Ausbreitungen und Folgeeinsätze. Die Daten laden nach dem Fenster und bleiben einen Tag gespeichert.',
                'SimModus-Einsatzfenster: Vorheriger und Nächster zeigen wie im Spiel, wie viele Einsätze davor und danach kommen.',
            ],
            en: [
                'The SimModus mission window shows the mission type and expansion, average credits (with the factor of a credits event), possible patients, possibly needed vehicles, expansions and follow-up missions. The data loads after the window and is kept for a day.',
                'Sim mode mission window: Previous and Next show how many missions come before and after, as in the game.',
            ],
            nl: [
                'Het SimModus-inzetvenster toont inzettype en uitbreiding, gemiddeld aantal credits (bij een creditsactie met factor), mogelijke patiënten, mogelijk benodigde voertuigen, uitbreidingen en vervolginzetten. De gegevens laden na het venster en blijven een dag bewaard.',
                'Sim-modus inzetvenster: Vorige en Volgende tonen zoals in het spel hoeveel inzetten ervoor en erna komen.',
            ],
        },
        {
            version: '1.15.1',
            de: [
                'SimModus: Vorschlag, Alarmieren und die übrigen Buttons im Tab Fahrzeuge stehen jetzt auch in breiten Fenstern fest am rechten Rand und wandern nicht mehr mit der Länge der Fehlt-Liste.',
            ],
            en: [
                'Sim mode: Suggest, Dispatch and the other buttons in the Vehicles tab now stay at the right edge in wide windows too and no longer move with the length of the missing list.',
            ],
            nl: [
                'SimModus: Voorstel, Alarmeren en de andere knoppen in het tabblad Voertuigen staan nu ook in brede vensters vast aan de rechterrand en verschuiven niet meer met de lengte van de lijst met wat ontbreekt.',
            ],
        },
        {
            version: '1.15.0',
            de: [
                'SimModus-Einsatzliste: Einsatzarten als Tabs mit Anzahl, darunter Suche, Sortierung und Geschwindigkeit, dann die Status-Filter. Eine Fußzeile zählt Einsätze und Patienten.',
            ],
            en: [
                'SimModus mission list: mission types as tabs with their count, then search, sorting and speed, then the state filters. A footer counts missions and patients.',
            ],
            nl: [
                'SimModus-inzetlijst: inzetsoorten als tabbladen met aantal, daaronder zoeken, sorteren en snelheid, dan de statusfilters. Een voettekst telt inzetten en patiënten.',
            ],
        },
        {
            version: '1.14.0',
            de: [
                'Neu: Für die Einsatzliste wählst du Layout und Design getrennt, darunter ein SimModus-Design im Stil des SimModus-Einsatzfensters.',
                'Neu: SimModus-Layout für die Einsatzliste – jeder Einsatz eine Zeile, nach Status gruppiert, wahlweise kompakt.',
            ],
            en: [
                'New: choose the mission list\'s layout and design separately, including a Sim mode design that matches the Sim mode mission window.',
                'New: Sim mode layout for the mission list – one row per mission, grouped by state, optionally compact.',
            ],
            nl: [
                'Nieuw: kies indeling en ontwerp van de inzetlijst apart, met een SimModus-ontwerp in de stijl van het SimModus-inzetvenster.',
                'Nieuw: SimModus-indeling voor de inzetlijst – één regel per inzet, gegroepeerd op status, optioneel compact.',
            ],
        },
        {
            version: '1.13.0',
            de: [
                'Neu im SimModus: Nach „Alarmieren und weiter“ zeigt ein Streifen unter der oberen Leiste kurz die Meldung des Spiels, zum Beispiel welches Fahrzeug informiert wurde. Erfolg verschwindet nach fünf Sekunden, ein Fehler bleibt, bis du ihn schließt.',
                'Neu: Unter Layout wählst du das Einsatzfenster-Layout: Standard (Anordnung des Spiels), Custom (LSS-Redesign mit einklappbaren Bereichen und Eckdaten) oder SimModus. Jedes Layout lässt sich mit jedem Design kombinieren.',
                'Neu: Unter Redesign wählst du das Einsatzfenster-Design getrennt von der Ansicht unter Layout: Standard (wie im Spiel), Custom (LSS-Redesign) oder SimModus. Jedes Fenster kann jedes Design tragen. Die Auswahl ersetzt den Schalter „Einsatzfenster gestalten“.',
                'SimModus: Die AAO-Leiste zeigt eine Zeile mit „N weitere“ und hält ihren Platz, bis das Spiel die passenden AAO berechnet hat. Die Fahrzeugliste darunter springt beim Öffnen nicht mehr.',
                'SimModus: Vorschlag, Alarmieren und die übrigen Buttons im Tab Fahrzeuge bleiben rechtsbündig an ihrem Platz, egal wie viel noch fehlt. Eine lange Fehlt-Liste wird gekürzt. In sehr schmalen Fenstern stehen die Buttons in einer eigenen Zeile am rechten Rand.',
                'SimModus: Fehlt nach dem Vorschlag noch etwas und lädst du mit „Mehr laden“ weitere Fahrzeuge, ergänzt ein erneuter Druck auf „Vorschlag“ die nun passenden Fahrzeuge. Ist nichts mehr zu ergänzen, nimmt er den Vorschlag wie bisher zurück.',
            ],
            en: [
                'New in sim mode: after “Dispatch and next”, a strip under the top bar briefly shows the game\'s message, for example which vehicle was informed. A confirmation leaves after five seconds; an error stays until you close it.',
                'New: under Layout you choose the mission window layout: Standard (the game\'s arrangement), Custom (LSS-Redesign with collapsible sections and key details) or Sim mode. Every layout works with every design.',
                'New: under Redesign you choose the mission window design apart from the view under Layout: Standard (as in the game), Custom (LSS-Redesign) or Sim mode. Each window can wear each design. The choice replaces the “Restyle mission windows” switch.',
                'SimModus: the ARR bar shows one row with “N more” and keeps its place until the game has worked out the matching rules. The vehicle list below no longer jumps when the window opens.',
                'Sim mode: Suggest, Dispatch and the other buttons in the Vehicles tab stay right-aligned in their place, however much is missing. A long missing list is shortened. In very narrow windows the buttons get a row of their own at the right edge.',
                'Sim mode: if something is still missing after the suggestion and you load more vehicles, pressing “Suggest” again adds the vehicles that now fit. With nothing left to add, it takes the suggestion back as before.',
            ],
            nl: [
                'Nieuw in de simmodus: na „Alarmeren en volgende” toont een strook onder de bovenste balk kort de melding van het spel, bijvoorbeeld welk voertuig is geïnformeerd. Een bevestiging verdwijnt na vijf seconden, een fout blijft staan tot je hem sluit.',
                'Nieuw: onder Layout kies je de indeling van het inzetvenster: Standaard (indeling van het spel), Custom (LSS-Redesign met inklapbare delen en kerngegevens) of SimModus. Elke indeling werkt met elk ontwerp.',
                'Nieuw: onder Redesign kies je het ontwerp van het inzetvenster los van de weergave onder Layout: Standaard (zoals in het spel), Custom (LSS-Redesign) of SimModus. Elk venster kan elk ontwerp dragen. De keuze vervangt de schakelaar ‘Inzetvensters opmaken’.',
                'SimModus: de balk met uitrukvoorstellen toont één rij met „N meer” en houdt zijn plaats vast tot het spel de passende voorstellen heeft berekend. De voertuiglijst eronder verspringt niet meer bij het openen.',
                'SimModus: Voorstel, Alarmeren en de andere knoppen in het tabblad Voertuigen blijven rechts uitgelijnd op hun plek, hoeveel er ook ontbreekt. Een lange lijst met ontbrekende voertuigen wordt ingekort. In zeer smalle vensters krijgen de knoppen een eigen regel aan de rechterrand.',
                'SimModus: ontbreekt er na het voorstel nog iets en laad je met „Meer laden” extra voertuigen, dan vult een nieuwe druk op „Voorstel” aan met de voertuigen die nu passen. Valt er niets meer aan te vullen, dan neemt hij het voorstel zoals voorheen terug.',
            ],
        },
        {
            version: '1.12.0',
            de: [
                'Neu: Die Einstellungen trennen drei Bereiche, die du einzeln schaltest: Redesign (Farben und Effekte), Layout (Anordnung, z. B. das Kartenlayout, die SimModus-Ansicht und der einklappbare Bedarf in der Einsatzliste) und Features (z. B. First Responder sowie Fahrzeugvorschlag und Rückmeldevorlagen im SimModus). First Responder funktioniert jetzt auch ohne gestaltetes Einsatzfenster.',
            ],
            en: [
                'New: the settings separate three areas that you turn on separately: Redesign (colours and effects), Layout (arrangement, such as the map layout, the Sim mode view and the collapsible needs in the mission list) and Features (such as First Responder, and the vehicle suggestion and reply templates in Sim mode). First Responder now also works without the restyled mission window.',
            ],
            nl: [
                'Nieuw: de instellingen scheiden drie onderdelen die je apart schakelt: Redesign (kleuren en effecten), Lay-out (indeling, zoals de kaartindeling, de SimModus-weergave en de inklapbare behoeften in de inzetlijst) en Functies (zoals First Responder en het voertuigvoorstel en de terugmeldingssjablonen in SimModus). First Responder werkt nu ook zonder opgemaakt inzetvenster.',
            ],
        },
        {
            version: '1.11.0',
            de: [
                'Neu: das SimModus-Einsatzfenster. Du wählst es in der Ansicht unter „Einsatzfenster-Ansicht“. Links stehen die Einsatzdaten mit Bedarf, Anfahrt mit oder ohne Sondersignal, Patienten und Lage vor Ort. Oben siehst du Fortschritt, Restzeit, Eingangszeit, Status und Einsatznummer. Die Tabs heißen Im Einsatz, Fahrzeuge (mit AAO, Vorschlag und First Responder), Patienten, Maßnahmen und Dokumentation. „Vorschlag“ merkt freie Fahrzeuge für den offenen Bedarf vor, alarmiert aber nicht. In der Dokumentation antwortest du mit „@“ und nutzt Vorlagen mit Variablen wie {einsatz} oder {fehlt}. Ein Sprechwunsch lässt den Tab Im Einsatz blinken. Jeder Klick löst genau eine Aktion des Spiels aus. Über „Standardfenster“ geht es zurück.',
            ],
            en: [
                'New: the Sim mode mission window. Choose it in the view menu under “Mission window view”. The mission data is on the left with requirements, response with or without siren, patients and the situation on scene. Progress, remaining time, creation time, state and mission number are at the top. The tabs are Assigned, Vehicles (with dispatch rules, Suggest and First Responder), Patients, Actions and Log. “Suggest” selects free vehicles for the open requirements but does not dispatch. In the log you reply with “@” and use templates with variables such as {mission} or {missing}. A request to speak makes the Assigned tab blink. Each click triggers exactly one action of the game. “Standard window” switches back.',
            ],
            nl: [
                'Nieuw: het SimModus-inzetvenster. Je kiest het in de weergave onder „Weergave inzetvenster”. Links staan de inzetgegevens met benodigdheden, aanrijden met of zonder prio, patiënten en de situatie ter plaatse. Bovenaan zie je voortgang, resterende tijd, begintijd, status en inzetnummer. De tabbladen heten Ingezet, Voertuigen (met uitrukvoorstellen, Voorstel en First Responder), Patiënten, Maatregelen en Documentatie. „Voorstel” selecteert vrije voertuigen voor wat nog ontbreekt, maar alarmeert niet. In de documentatie antwoord je met „@” en gebruik je sjablonen met variabelen zoals {inzet} of {ontbreekt}. Een spraakaanvraag laat het tabblad Ingezet knipperen. Elke klik voert precies één actie van het spel uit. Met „Standaardvenster” ga je terug.',
            ],
        },
        {
            version: '1.10.1',
            de: [
                'Behoben: Mehrfaches Drücken von First Responder (Knopf oder Hotkey), bevor die Seite umspringt, alarmiert keine weiteren Fahrzeuge mehr. Ein Druck alarmiert genau ein Fahrzeug.',
                'Geändert: First Responder nimmt jetzt wie FirstResponderReloaded auch passende Fahrzeuge, die durch einen Kategorie-Tab oder die Suche in der Fahrzeugliste ausgeblendet sind. Bisher sprang es dann zum nächsten Einsatz.',
            ],
            en: [
                'Fixed: Pressing First Responder (button or hotkey) several times before the page changes no longer dispatches extra vehicles. One press dispatches exactly one vehicle.',
                'Changed: like FirstResponderReloaded, First Responder now also picks matching vehicles hidden by a category tab or the search in the vehicle list. Before, it skipped to the next mission.',
            ],
            nl: [
                'Opgelost: Meerdere keren op First Responder drukken (knop of sneltoets) voordat de pagina wisselt, alarmeert geen extra voertuigen meer. Eén druk alarmeert precies één voertuig.',
                'Gewijzigd: net als FirstResponderReloaded kiest First Responder nu ook passende voertuigen die door een categorietab of de zoekfunctie in de voertuiglijst verborgen zijn. Voorheen ging het dan naar de volgende inzet.',
            ],
        },
        {
            version: '1.10.0',
            de: [
                'Neu: In den Einstellungen von LSS-Redesign kannst du deine Einstellungen für diese Spielversion als Datei exportieren und später wieder importieren.',
            ],
            en: [
                'New: In the LSS-Redesign settings you can export your settings for this game edition to a file and import them again later.',
            ],
            nl: [
                'Nieuw: In de instellingen van LSS-Redesign kun je je instellingen voor deze spelversie als bestand exporteren en later weer importeren.',
            ],
        },
        {
            version: '1.9.2',
            de: [
                'Behoben: First Responder zeigt in den Einstellungen jetzt alle eigenen Fahrzeugtypen. Die Namen kommen aus dem Fahrzeugkatalog von LSS-Manager.',
                'Der Tab „Ansicht“ heißt jetzt „LSSR“ und nutzt die ganze Breite der Seitenleiste.',
            ],
            en: [
                'Fixed: First Responder settings now list all your vehicle types. The names come from the LSS-Manager vehicle catalog.',
                'The View tab is now called “LSSR” and uses the full width of the sidebar.',
            ],
            nl: [
                'Opgelost: First Responder toont in de instellingen nu al je voertuigtypen. De namen komen uit de voertuigcatalogus van LSS-Manager.',
                'Het tabblad Weergave heet nu ‘LSSR’ en gebruikt de volledige breedte van de zijbalk.',
            ],
        },
        {
            version: '1.9.1',
            de: [
                'Einsatzliste: „Offener Bedarf“ steht neben dem Fortschrittsbalken, und Patientenbedarf erscheint als kompakte Hinweise in einer Zeile. So passen mehr Einsätze auf den Bildschirm.',
                'Einsatzfenster: Der Titel steht in normaler Schreibweise und etwas kleiner und passt meist in eine Zeile.',
            ],
            en: [
                'Mission list: "Outstanding requirements" sits beside the progress bar, and patient needs appear as compact tags on one line, so more missions fit on screen.',
                'Mission window: the title uses normal case at a slightly smaller size and usually fits on one line.',
            ],
            nl: [
                'Inzetlijst: „Openstaande behoeften” staat naast de voortgangsbalk en patiëntbehoeften verschijnen als compacte labels op één regel, zodat er meer inzetten op het scherm passen.',
                'Inzetvenster: de titel staat in gewone hoofd- en kleine letters, iets kleiner, en past meestal op één regel.',
            ],
        },
        {
            version: '1.9.0',
            de: [
                'Auf der Polizei-Adresse zeigt die Bedarfstabelle jetzt dieselbe vollständige Vorschau. Links im Chat und in Rückmeldungen sind im Dunkelmodus und in Erwähnungen gut lesbar.',
                'Einsatzfenster im Dunkelmodus: einheitliche Flächen, ruhigere Fahrzeugzeilen, ein dunkles Antwortfeld und gut lesbare Patientenhinweise.',
                'Ansicht ist jetzt ein eigener Tab rechts neben Einsätze, Gebäude, Chat und Funk, erkennbar am Zeichen „LR“.',
                'Der Tab hat drei Bereiche: Einstellungen, Neuigkeiten mit diesen Hinweisen und Info mit Spiellinks und Versionen.',
                'Einsatzfenster: „Auswahl aufheben“ neben den gewählten Fahrzeugen wählt alle auf einmal ab. Die Fahrzeug-Chips haben oben mehr Abstand.',
            ],
            en: [
                'On the Police address the requirements table now shows the same full preview. Links in the chat and mission replies are readable in dark mode and in mentions.',
                'Mission window in dark mode: consistent surfaces, calmer vehicle rows, a dark reply field and readable patient notices.',
                'View is now its own tab on the right of Missions, Buildings, Chat and Radio, marked "LR".',
                'The tab has three sections: Settings, What\'s new with these notes, and About with game links and versions.',
                'Mission window: "Clear selection" next to the picked vehicles unticks them all at once. The vehicle chips have more space above them.',
            ],
            nl: [
                'Op het politie-adres toont de behoeftentabel nu hetzelfde volledige overzicht. Links in de chat en in reacties zijn goed leesbaar in donkere modus en bij vermeldingen.',
                'Inzetvenster in donkere modus: consistente vlakken, rustigere voertuigrijen, een donker antwoordveld en goed leesbare patiëntmeldingen.',
                'Weergave is nu een eigen tabblad rechts naast Inzetten, Gebouwen, Chat en Radio, herkenbaar aan het teken „LR”.',
                'Het tabblad heeft drie onderdelen: Instellingen, Nieuw met deze notities en Info met spellinks en versies.',
                'Inzetvenster: „Selectie wissen” naast de gekozen voertuigen maakt ze allemaal tegelijk ongedaan. De voertuigchips hebben meer ruimte erboven.',
            ],
        },
        {
            version: '1.8.21',
            de: [
                'Neu: First Responder im Einsatzfenster. Unter Ansicht wählst du die Fahrzeugtypen. Ein Klick auf „FR alarmieren“ wählt das erste passende freie Fahrzeug und alarmiert es, auf Wunsch mit „weiter“.',
                '„FR alarmieren + teilen“ gibt den Einsatz zusätzlich im Verband frei. Ist er schon geteilt, zeigt der Knopf ein Häkchen. Bist du schon beteiligt oder passt kein Fahrzeug, geht es zum nächsten Einsatz. Ein Tastenkürzel ist optional.',
            ],
            en: [
                'New: First Responder in the mission window. Choose the vehicle types under View. "FR dispatch" picks the first matching free vehicle and dispatches it, optionally continuing to the next mission.',
                '"FR dispatch + share" also shares the mission with the alliance and shows a check mark once it is shared. If you are already involved or no vehicle matches, it moves to the next mission. A keyboard shortcut is optional.',
            ],
            nl: [
                'Nieuw: First Responder in het inzetvenster. Kies de voertuigtypen onder Weergave. „FR alarmeren” kiest het eerste passende vrije voertuig en alarmeert het, desgewenst met „volgende”.',
                '„FR alarmeren + delen” deelt de inzet ook met het team en toont een vinkje zodra hij gedeeld is. Ben je al betrokken of past geen voertuig, dan gaat het naar de volgende inzet. Een sneltoets is optioneel.',
            ],
        },
        {
            version: '1.8.20',
            de: [
                'Einsatzfenster: Die Fahrzeugliste reagiert schneller, wenn sich Fahrzeiten ändern. Das Aussehen bleibt gleich.',
            ],
            en: [
                'Mission window: the vehicle list responds faster when travel times change. It looks the same.',
            ],
            nl: [
                'Inzetvenster: de voertuiglijst reageert sneller wanneer reistijden veranderen. Het uiterlijk blijft hetzelfde.',
            ],
        },
        {
            version: '1.8.19',
            de: [
                'Einsatzfenster auf breiten Bildschirmen: Der Kopf bleibt stehen, und nur die Listen scrollen, links Fahrzeuge auf Anfahrt und vor Ort, rechts die auswählbaren Fahrzeuge.',
                'AAO sowie Bedarf und Hinweise lassen sich einklappen; die Wahl gilt für alle Einsätze. Die Box Bedarf und Hinweise ist rot, gelb oder grün wie im Spiel, und die Sortierung steht in ihrem Kopf.',
                'Die Knöpfe für die maximale Entfernung liegen hinter einem Zahnrad neben den Fahrzeuggruppen. Die Sprungleiste ist entfernt.',
            ],
            en: [
                'Mission window on wide screens: the header stays put and only the lists scroll, vehicles en route and at the mission on the left, selectable vehicles on the right.',
                'Dispatch rules and requirements and notes can be collapsed; the choice applies to every mission. The requirements box is red, yellow or green like the game, with the sorting in its header.',
                'The maximum distance buttons sit behind a gear next to the vehicle categories. The jump row is gone.',
            ],
            nl: [
                'Inzetvenster op brede schermen: de kop blijft staan en alleen de lijsten scrollen, links voertuigen onderweg en ter plaatse, rechts de selecteerbare voertuigen.',
                'Uitrukvoorstellen en behoeften en meldingen kunnen worden ingeklapt; de keuze geldt voor alle inzetten. Het vak behoeften is rood, geel of groen zoals in het spel, met de sortering in de kop.',
                'De knoppen voor de maximale afstand zitten achter een tandwiel naast de voertuiggroepen. De springbalk is verdwenen.',
            ],
        },
        {
            version: '1.8.18',
            de: [
                'Fahrzeuge auf Anfahrt und vor Ort stehen in je einer Zeile: Status als Kachel, Ankunft kurz und rechtsbündig, Wache und Besitzer ohne Umbruch.',
                'Die Sprungleiste zeigt die Lage: wie viele Fahrzeuge anfahren und wann das nächste ankommt, wie viele vor Ort sind und, falls vorhanden, Sprechwünsche.',
            ],
            en: [
                'Vehicles en route and at the mission take one line each: the status as a tile, the arrival short and right-aligned, and station and owner without breaks.',
                'The jump row shows the situation: how many vehicles are en route and when the next arrives, how many are at the mission and, if any, radio requests.',
            ],
            nl: [
                'Voertuigen onderweg en ter plaatse staan elk op één regel: de status als tegel, de aankomst kort en rechts uitgelijnd, en post en eigenaar zonder afbreking.',
                'De springbalk toont de situatie: hoeveel voertuigen onderweg zijn en wanneer de eerste aankomt, hoeveel ter plaatse zijn en, indien aanwezig, spraakaanvragen.',
            ],
        },
        {
            version: '1.8.17',
            de: [
                'Fahrzeugliste im Einsatzfenster: Der Status ist eine große Kachel in der Farbe des Spiels, und die Anfahrt steht kurz und rechtsbündig da, zum Beispiel 2:14.',
                'Ausgewählte Fahrzeuge sind in der Liste markiert und stehen als Chips in der Alarmleiste. Ein Klick auf einen Chip wählt das Fahrzeug wieder ab.',
                '„Noch offen“ steht jetzt in der Alarmleiste neben Alarmieren und verdeckt nicht mehr den Anfang der Liste.',
                'Fahrzeugfenster: Aktionen stehen in einer Reihe, die Pfeile sind eigene Knöpfe und die Einsatz-Tabs sind ruhiger.',
            ],
            en: [
                'Mission vehicle list: the status is a large tile in the game\'s colour, and the arrival time is short and right-aligned, for example 2:14.',
                'Picked vehicles are marked in the list and appear as chips in the dispatch bar. Clicking a chip deselects the vehicle.',
                '"Still needed" now sits in the dispatch bar next to the dispatch buttons instead of covering the top of the list.',
                'Vehicle window: actions form one row, the arrows are separate buttons and the mission tabs are quieter.',
            ],
            nl: [
                'Voertuiglijst in het inzetvenster: de status is een grote tegel in de kleur van het spel, en de rijtijd staat kort en rechts uitgelijnd, bijvoorbeeld 2:14.',
                'Geselecteerde voertuigen zijn gemarkeerd in de lijst en staan als chips in de alarmbalk. Een klik op een chip deselecteert het voertuig.',
                '"Nog nodig" staat nu in de alarmbalk naast Alarmeren en bedekt niet meer het begin van de lijst.',
                'Voertuigvenster: acties staan op één rij, de pijlen zijn losse knoppen en de inzettabbladen zijn rustiger.',
            ],
        },
        {
            version: '1.8.16',
            de: [
                'Im Einsatzfenster füllt der Fahrzeugbedarf die ganze Breite. Fahrzeuge erscheinen darunter nicht mehr doppelt, und eine Leiste zeigt beim Auswählen, was noch fehlt.',
                'Sprungknöpfe führen zur AAO und zur Fahrzeugliste. Hinweise, AAO-Schaltflächen und kleine Knöpfe sind besser lesbar und leichter zu treffen.',
                'Funk: Fahrzeugnamen brechen nicht mehr zeichenweise um. Einsatzkarten: Patienten stehen bündig unter dem Balken. Die Einsatzsuche ist beschriftet.',
                'Gebäudefenster: ruhige Tabs, getrennte Knöpfe und kompakte Fahrzeugzeilen. Eigene Fahrzeuggrafiken werden passend verkleinert. Das × zum Schließen ist gut sichtbar.',
            ],
            en: [
                'In the mission window the vehicle needs fill the full width, vehicles no longer appear twice below them, and a bar shows what is still needed while you choose.',
                'Jump buttons lead to the dispatch rules and the vehicle list. Notices, dispatch buttons and small buttons are easier to read and hit.',
                'Radio: vehicle names no longer break mid-word. Mission cards: patients line up under the bar. The mission search is labelled.',
                'Building window: quiet tabs, separate buttons and compact vehicle rows. Custom vehicle graphics scale to fit. The close × is easy to see.',
            ],
            nl: [
                'In het inzetvenster vullen de voertuigbehoeften de hele breedte, voertuigen staan er niet meer dubbel onder en een balk toont tijdens het kiezen wat nog nodig is.',
                'Springknoppen leiden naar de uitrukvoorstellen en de voertuiglijst. Meldingen, uitrukvoorstellen en kleine knoppen zijn beter leesbaar en makkelijker te raken.',
                'Radio: voertuignamen breken niet meer midden in het woord af. Inzetkaarten: patiënten staan netjes onder de balk. Het zoekveld voor inzetten heeft een label.',
                'Gebouwvenster: rustige tabbladen, losse knoppen en compacte voertuigregels. Eigen voertuigafbeeldingen worden passend verkleind. Het sluitkruisje is goed zichtbaar.',
            ],
        },
        {
            version: '1.8.15',
            de: [
                'Gebäude-, Fahrzeug- und Aufgabenfenster haben aufgeräumte Bedienelemente. Aufgaben zeigen ihren Fortschritt neben einem schmalen Balken.',
                'Im Ansicht-Menü wählst du die Sprache der Oberfläche pro Spieladresse. Standard ist die Sprache des Spiels.',
                'Im Einsatzfenster steht jedes Fahrzeug in einer Zeile, Links sind gut lesbar und AAO-Namen haben mehr Platz. Funksprüche stehen in festen Spalten.',
                'Bedienelemente, Symbole und Fortschrittsbalken sind für Screenreader und Tastatur benannt.',
            ],
            en: [
                'Building, vehicle and task windows have tidier controls. Tasks show their progress beside a slim bar.',
                'Choose the interface language per game address in the View menu. By default it follows the game.',
                'In the mission window each vehicle stays on one row, links are readable and dispatch-rule names get more room. Radio messages line up in fixed columns.',
                'Controls, icons and progress bars are named for screen readers and keyboard use.',
            ],
            nl: [
                'Gebouw-, voertuig- en taakvensters hebben overzichtelijkere knoppen. Taken tonen hun voortgang naast een smalle balk.',
                'Kies in het menu Weergave de taal van de interface per spelwebsite. Standaard volgt die het spel.',
                'In het inzetvenster staat elk voertuig op één regel, links zijn goed leesbaar en uitrukvoorstellen krijgen meer ruimte. Meldingen staan in vaste kolommen.',
                'Knoppen, pictogrammen en voortgangsbalken hebben een naam voor schermlezers en toetsenbord.',
            ],
        },
        {
            version: '1.8.14',
            de: [
                'Die Einsatzliste bündelt Filter, Spielgeschwindigkeit und Verbandsaktionen. Suche und Sortierung stehen direkt darunter.',
                'Einsatzzähler, Anfahrtszeiten, AAO-Schaltflächen und Gebäudenamen bleiben bei wenig Platz lesbar.',
                'Die Patientenleiste zeigt laufende Behandlungen und offene Anforderungen neben dem Schalter des Spiels. Die Fahrzeugbedarfstabelle nutzt bei Platz mehrere Spalten.',
            ],
            en: [
                'The mission list groups filters, game speed and alliance actions, with search and sorting directly below.',
                'Mission counts, arrival times, dispatch buttons and building names stay readable in tight spaces.',
                'The patient bar shows active treatment and outstanding needs next to the game’s toggle. The vehicle needs table uses several columns when space allows.',
            ],
            nl: [
                'De inzetlijst groepeert filters, spelsnelheid en teamacties. Zoeken en sorteren staan er direct onder.',
                'Inzettellers, aanrijtijden, uitrukvoorstellen en gebouwnamen blijven leesbaar bij weinig ruimte.',
                'De patiëntenbalk toont lopende behandelingen en openstaande behoeften naast de knop van het spel. De tabel met voertuigbehoeften gebruikt meerdere kolommen als er ruimte is.',
            ],
        },
        {
            version: '1.8.13',
            de: ['Die Filterleiste zeigt auch geschlossen, wie viele der erweiterten Einsatzfilter aktiv sind.'],
            en: ['The filter bar shows how many advanced mission filters are active, even when closed.'],
            nl: ['De filterbalk toont hoeveel uitgebreide inzetfilters actief zijn, ook als het paneel gesloten is.'],
        },
        {
            version: '1.8.12',
            de: [
                'Pfeile zeigen, welche Bedarfs- und Patientenleisten du aufklappen kannst.',
                'Die Einsatzliste baut Bedarfszeilen beim Aufklappen auf und berechnet sie nur bei relevanten Spieländerungen neu.',
            ],
            en: [
                'Chevrons identify expandable requirements and patient summaries.',
                'The mission list builds requirement rows when opened and refreshes them only when the relevant game data changes.',
            ],
            nl: [
                'Pijltjes geven aan welke overzichten van behoeften en patiënten je kunt uitklappen.',
                'De inzetlijst bouwt behoefteregels bij het uitklappen op en werkt ze alleen bij als de bijbehorende spelgegevens veranderen.',
            ],
        },
        {
            version: '1.8.11',
            de: [
                'Der Personalbedarf berücksichtigt geeignete anfahrende und angehakte Fahrzeuge. Ohne genaue Besatzungsstärke zeigt die Vorschau eine Spanne.',
                'Fahrzeuge, Personal und weitere Ressourcen lassen sich nach Name oder offener Menge sortieren.',
                'Einsatzkarten fassen Bedarf und Patienten kompakt zusammen. Eigene, geteilte und geplante Einsätze verwenden im Einsatzfenster dieselben Bedarfsabschnitte.',
            ],
            en: [
                'The personnel preview accounts for eligible units en route and checked vehicles. It shows a range when the exact crew size is unavailable.',
                'Sort vehicles, personnel and other resources by name or outstanding quantity.',
                'Mission cards summarize requirements and patients. Own, shared and scheduled missions use the same requirements sections in the mission window.',
            ],
            nl: [
                'De personeelsschatting houdt rekening met geschikte aanrijdende en aangevinkte voertuigen. Bij onbekende bezetting toont de schatting een bereik.',
                'Sorteer voertuigen, personeel en overige middelen op naam of openstaand aantal.',
                'Inzetkaarten vatten behoeften en patiënten samen. Eigen, gedeelde en geplande inzetten gebruiken dezelfde behoeftesecties in het inzetvenster.',
            ],
        },
        {
            version: '1.8.10',
            de: [
                'Eine kompakte Leiste zeigt Patienten vor Ort, laufende Behandlungen und offenen Bedarf.',
                'Die Reiter Chat und Funk markieren neue Nachrichten und Sprechwünsche.',
                'Fahrzeuge, Personal und weitere Ressourcen stehen in eigenen Abschnitten. Die Vorschau berücksichtigt anfahrende und angehakte Fahrzeuge sowie dokumentierte Doppelfunktionen der Spielausgabe.',
            ],
            en: [
                'A compact bar shows patients on scene, active treatment and outstanding needs.',
                'The Chat and Radio tabs mark new messages and radio requests.',
                'Vehicles, personnel and other resources have separate sections. The preview accounts for units en route, checked vehicles and documented dual roles for each supported edition.',
            ],
            nl: [
                'Een compacte balk toont patiënten ter plaatse, lopende behandelingen en openstaande behoeften.',
                'De tabbladen Chat en Radio markeren nieuwe berichten en spreekwensen.',
                'Voertuigen, personeel en overige middelen hebben eigen secties. Het overzicht houdt rekening met aanrijdende en aangevinkte voertuigen en gedocumenteerde dubbele functies per spelversie.',
            ],
        },
        {
            version: '1.8.9',
            de: ['Das Einsatzfenster und seine Spalten verwenden wieder die Maße des Spiels.', 'Der Fahrzeugbedarf übernimmt die Fahrzeugnamen und Mengen aus dem laufenden Einsatz.', 'Beim Wechsel der Übersichtsbreite bleibt der Tastaturfokus auf dem Spiel-Bedienelement.'],
            en: ['The mission window and its columns use the game’s original dimensions.', 'Vehicle requirements use names and quantities from the live mission.', 'Keyboard focus stays on native game controls when the overview changes width.'],
            nl: ['Het inzetvenster en de kolommen gebruiken weer de afmetingen van het spel.', 'De voertuigvereisten gebruiken de namen en aantallen uit de actuele inzet.', 'Bij een andere breedte van het overzicht blijft de toetsenbordfocus op het oorspronkelijke bedieningselement.'],
        },
        {
            version: '1.8.8',
            de: ['Die Fahrzeugliste nutzt bei schmalen Einsatzfenstern die volle Breite. Verbandsaktionen stehen oben in der Einsatzliste.', 'Suche und Sortierung bleiben bei geschlossenen Filtern erreichbar. Die Filterleiste zeigt die aktiven Filter.', 'Der Fahrzeugbedarf zeigt offene Fahrzeuge oder eine Teilvorschau. Die Ansichtseinstellungen sind übersichtlicher gruppiert.'],
            en: ['The vehicle list uses the full width in narrower mission windows. Alliance actions are at the top of the mission list.', 'Mission search and sorting stay visible when filters are closed. The filter bar counts active filters.', 'The vehicle requirements summary shows what is open or indicates a partial preview. View settings are now grouped more clearly.'],
            nl: ['De voertuigenlijst gebruikt de volledige breedte in smallere inzetvensters. Alliantieacties staan boven de inzetlijst.', 'Zoeken en sorteren blijven beschikbaar als filters gesloten zijn. De filterbalk toont het aantal actieve filters.', 'De samenvatting toont hoeveel voertuigen nog nodig zijn of geeft een gedeeltelijk overzicht aan. Weergave-instellingen zijn duidelijker gegroepeerd.'],
        },
        {
            version: '1.8.7',
            de: [
                'Beim Verkleinern des Browsers bleiben das Einsatzfenster, der Schließen-Knopf und die Alarmleiste erreichbar.',
                'Ab 900 Pixeln Innenbreite stehen AAO und Fahrzeugliste nebeneinander. Sprungschaltflächen führen auch per Tastatur zu beiden Bereichen.',
                'Die Fahrzeugliste ist bis zu 480 Pixel breit und bricht lange Fahrzeug- und Wachennamen um.',
                'Der laufende Start-Countdown fällt bei geplanten Einsätzen im Einsatzkopf stärker auf.',
                'Im deutschen Leitstellenspiel zeigt der Fahrzeugbedarf, welche häufigen Anforderungen bereits abgedeckt und welche noch offen sind.',
                'Kartenfilter, Einsatzsuche und Sortierung haben zugängliche Namen. Ein gestrichelter Rand kennzeichnet ausgeschlossene Einsatzfilter zusätzlich zur Farbe.',
            ],
            en: [
                'The mission window, close button and dispatch bar stay in view when you make the browser smaller.',
                'Dispatch rules and the vehicle list sit side by side from 900 pixels of mission width. Jump buttons take you to either section by keyboard or mouse.',
                'The vehicle list uses up to 480 pixels and wraps long vehicle and station names.',
                'The scheduled mission header highlights the live countdown to the start.',
                'In the German edition, vehicle requirements show which common needs are covered and which are still open.',
                'Map filters, mission search and sorting have accessible names. A dashed edge marks excluded mission filters in addition to color.',
            ],
            nl: [
                'Het inzetvenster, de sluitknop en de alarmeringsbalk blijven bereikbaar als je het browservenster verkleint.',
                'Vanaf 900 pixels binnenbreedte staan de uitrukvoorstellen en de voertuigenlijst naast elkaar. Met snelknoppen ga je ook via het toetsenbord naar beide onderdelen.',
                'De voertuigenlijst is maximaal 480 pixels breed. Lange voertuig- en postnamen lopen door op de volgende regel.',
                'Bij geplande inzetten valt de lopende afteltimer tot de start beter op in de inzetkop.',
                'In de Duitse spelversie zie je welke veelvoorkomende voertuigvereisten zijn gedekt en welke nog openstaan.',
                'Kaartfilters, de zoekfunctie en de sortering hebben toegankelijke namen. Een gestreepte rand markeert uitgeschakelde inzetfilters ook zonder kleur.',
            ],
        },
        {
            version: '1.8.6',
            de: ['Die Einsatzfilter bleiben kompakt und behalten unabhängig vom Zählerstand gleich breite Buttons.', 'Einheitliche Farben für Übersicht und Einsatzfenster folgen dem Hell-, Dunkel- oder Automatikmodus des Spiels.', 'Ansichtsmodus und Seitenleistenbreite werden zwischen offenen Übersichten derselben Spieladresse synchronisiert.'],
            en: ['Mission filters stay compact with equal button widths independent of their counters.', 'Consistent overview and mission colors follow the game’s Light, Dark or Automatic theme.', 'Display mode and sidebar width stay synchronized between open overviews on the same game site.'],
            nl: ['Inzetfilters blijven compact met even brede knoppen, onafhankelijk van de tellerstand.', 'Gelijke kleuren voor overzicht en inzetvensters volgen het lichte, donkere of automatische spelthema.', 'Weergavemodus en zijbalkbreedte blijven gelijk tussen geopende overzichten op hetzelfde speladres.'],
        },
        {
            version: '1.8.5',
            de: [
                'Die Statusleiste steht bei vorgeplanten Einsätzen auf einer Höhe mit Countdown, Dauer und Credits.',
                'Unter Ansicht kannst du Einsatzkarten, Spielbuttons, Eckdaten, Fahrzeugbedarf und Spalten einzeln umschalten.',
            ],
            en: [
                'The status bar lines up with the countdown, duration and reward in scheduled missions.',
                'View lets you toggle mission cards, game buttons, key details, vehicle requirements and columns individually.',
            ],
            nl: [
                'De statusbalk staat op dezelfde hoogte als de afteltimer, duur en beloning van geplande inzetten.',
                'Via Weergave kun je inzetkaarten, spelknoppen, kerngegevens, voertuigvereisten en kolommen apart schakelen.',
            ],
        },
        {
            version: '1.8.4',
            de: [
                'Countdown, Dauer und Verdienst stehen im Einsatzkopf beim Einsatznamen.',
                'Die Übersicht erkennt das gemeinsame Format vorgeplanter Einsätze auch auf anderen Spielversionen.',
            ],
            en: [
                'The countdown, duration and reward appear in the mission header beside the title.',
                'Scheduled mission details are recognized in other game versions that use the same format.',
            ],
            nl: [
                'De afteltimer, duur en beloning staan bij de titel in de inzetkop.',
                'De gegevens van geplande inzetten worden ook herkend in andere spelversies met hetzelfde formaat.',
            ],
        },
        {
            version: '1.8.3',
            de: [
                'Vorgeplante Einsätze im deutschen Leitstellenspiel zeigen Countdown, Dauer und Verdienst direkt unter dem Einsatzkopf.',
                'Der Fahrzeugbedarf lässt sich aufklappen. Lange Fahrzeugnamen können umbrechen.',
            ],
            en: [
                'Scheduled missions in German Leitstellenspiel show the countdown, duration and reward just below the header.',
                'Open the vehicle requirements to see counts and full vehicle names.',
            ],
            nl: [
                'Geplande inzetten in het Duitse Leitstellenspiel tonen de afteltimer, duur en beloning direct onder de kop.',
                'Klap de voertuigvereisten uit om de aantallen en volledige voertuignamen te zien.',
            ],
        },
        {
            version: '1.8.2',
            de: [
                'Unter Ansicht kannst du Layout-Updates direkt prüfen und die Spielseite mit der neuen Version laden.',
                'Das Ansichtsmenü zeigt, ob das Layout von GitHub Pages stammt oder aus dem Installer geladen wurde.',
            ],
            en: [
                'In View you can check for layout updates and reload the game with the new version.',
                'The View menu shows where the layout came from.',
            ],
            nl: [
                'Via Weergave kun je lay-outupdates zoeken en de spelpagina met de nieuwe versie laden.',
                'Weergave toont waar de lay-out vandaan komt.',
            ],
        },
        {
            version: '1.8.1',
            de: [
                'Infohinweise und Fahrzeugdetails sind im Dunkelmodus kontrastreicher.',
                'AAO und Fahrzeugliste stehen ab 1.080 Pixeln Fensterbreite nebeneinander.',
            ],
            en: [
                'Info notices and vehicle details have higher contrast in dark mode.',
                'Dispatch rules and the vehicle list sit side by side from a window width of 1,080 pixels.',
            ],
            nl: [
                'Infomeldingen en voertuigdetails hebben meer contrast in de donkere modus.',
                'Uitrukvoorstellen en de voertuiglijst staan naast elkaar vanaf 1.080 pixels vensterbreedte.',
            ],
        },
        {
            version: '1.8.0',
            de: ['Neue Layout-Versionen werden nach einer Signaturprüfung von GitHub Pages geladen.'],
            en: ['New layout versions load from GitHub Pages after signature verification.'],
            nl: ['Nieuwe lay-outversies worden na controle van de handtekening geladen via GitHub Pages.'],
        },
        {
            version: '1.7.4',
            de: ['Die Spielübersicht meldet verfügbare Updates und bietet einen direkten Installationslink.'],
            en: ['The game overview reports available updates and offers a direct installation link.'],
            nl: ['Het speloverzicht meldt beschikbare updates en biedt een directe installatielink.'],
        },
        {
            version: '1.7.3',
            de: [
                'Einsatzkarten und ihre Buttons haben mehr Innenabstand.',
                'Die Layout-Version und die Installer-Version erscheinen getrennt unter Ansicht.',
            ],
            en: [
                'Mission cards and their buttons have more padding.',
                'View lists the layout version and installer version separately.',
            ],
            nl: [
                'Inzetkaarten en hun knoppen hebben meer binnenruimte.',
                'Weergave toont de lay-out- en installatieversie apart.',
            ],
        },
        {
            version: '1.7.2',
            de: ['Das Ansichtsmenü zeigt die Layout- und Installer-Version getrennt an.'],
            en: ['The View menu shows the layout and installer versions separately.'],
            nl: ['Het menu Weergave toont de lay-out- en installatieversie apart.'],
        },
        {
            version: '1.7.1',
            de: [
                'Das Layout folgt Hell, Dunkel und Automatisch aus den Spieleinstellungen.',
                'Ein Farbwechsel berechnet das Kartenlayout nicht mehr neu.',
            ],
            en: [
                'The layout follows Light, Dark and Automatic in the game settings.',
                'Theme changes no longer recalculate the map layout.',
            ],
            nl: [
                'De lay-out volgt Licht, Donker en Automatisch in de spelinstellingen.',
                'Een themawisseling berekent de kaartindeling niet meer opnieuw.',
            ],
        },
        {
            version: '1.7.0',
            de: ['Das Ansichtsmenü zeigt die geladene Layout-Version.'],
            en: ['The View menu shows the layout version currently running.'],
            nl: ['Het menu Weergave toont de actieve lay-outversie.'],
        },
        {
            version: '1.6.0',
            de: [
                'Beim ersten Öffnen der Spielübersicht nach dem Update erscheint dieses Changelog.',
                'Über das Ansichtsmenü kannst du es jederzeit wieder öffnen.',
            ],
            en: [
                'The changelog appears the first time you open the game overview after an update.',
                'You can reopen it from the View menu at any time.',
            ],
            nl: [
                'Bij de eerste keer openen van het speloverzicht na een update verschijnen deze wijzigingen.',
                'Je kunt ze altijd opnieuw bekijken via het menu Weergave.',
            ],
        },
        {
            version: '1.5.0',
            de: [
                'Ansichtsmodus, Seitenleistenbreite und Einsatzfenster-Optik werden je Spieladresse gespeichert.',
                'Überarbeitete Buttons, breitere Fahrzeuglisten und besser lesbare Einsatzkarten im Dunkelmodus.',
            ],
            en: [
                'Display mode, sidebar width and mission-window styling are saved separately for each game site.',
                'Updated buttons, wider vehicle lists and more readable mission cards in dark mode.',
            ],
            nl: [
                'Weergavemodus, zijbalkbreedte en de opmaak van inzetvensters worden per speladres opgeslagen.',
                'Vernieuwde knoppen, bredere voertuiglijsten en beter leesbare inzetten in de donkere modus.',
            ],
        },
    ];
