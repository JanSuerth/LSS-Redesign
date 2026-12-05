# LSS-Redesign

[English](../../../README.md) · [Deutsch](../de/README.md) · [Nederlands](README.md)

Een Tampermonkey-userscript voor de kaart, de inzetlijst en inzetvensters in Meldkamerspel, MissionChief, Leitstellenspiel en andere regionale edities.

## Installatie en updates

1. Installeer [Tampermonkey](https://www.tampermonkey.net/).
2. Open het [installatiescript van LSS-Redesign](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) en bevestig de installatie.
3. Laad het speloverzicht opnieuw. Onder **Weergave** vind je de instellingen, beide versienummers en **Controleren op updates**.

**Kaartindeling** toont de kaart en zijbalk naast elkaar vanaf 992 pixels. **Alleen stijl** past de bestaande indeling aan en **Oorspronkelijke weergave** herstelt de spelweergave. Je kunt inzetkaarten, spelknoppen en delen van het inzetvenster afzonderlijk instellen. De lay-out volgt het kleurenschema van het spel en bewaart je instellingen per speladres.

Ondertekende lay-outupdates komen via GitHub Pages. Kies **Spelpagina met de nieuwe lay-out laden** wanneer de knop verschijnt. Tampermonkey werkt het installatiescript afzonderlijk bij. In het [wijzigingsoverzicht](../../../CHANGELOG.md) hebben beide onderdelen een eigen geschiedenis.

## Lay-outversie kiezen

Kies via **Weergave → Lay-outversie** voor **Automatisch – nieuwste versie** of een gecontroleerde oudere versie. **Toepassen en herladen** bewaart de keuze per speladres, ook na installerupdates. Aanvankelijk zijn 1.8.4 en 1.8.5 beschikbaar.

Het menu toont de opgeslagen keuze en de werkelijk actieve versie. Als laden mislukt, wordt de meegeleverde versie gebruikt. Via **Tampermonkey → LSS-Redesign · Lay-outversie** kun je ook zonder het weergavemenu terug naar Automatisch. Open inzetvensters wisselen pas bij de volgende paginalading. [Details en herstel (Engels)](../../version-selection.md)

## Bijdragen

- [Meld een probleem of stel een wijziging voor](https://github.com/JanSuerth/LSS-Redesign/issues/new/choose). Nederlands en andere talen zijn welkom. Een korte Engelse samenvatting helpt als dat lukt.
- Bekijk de [open issues](https://github.com/JanSuerth/LSS-Redesign/issues) en de [handleiding voor bijdragers](../../../CONTRIBUTING.md) voor taken en pull requests.
- Vermeld de hostnaam van je spelversie in bugmeldingen. Gebruik voorbeeldgegevens of scherm spelersnamen, inzetlocaties, ID's en inloggegevens af. [Beveiligingsmeldingen](../../../SECURITY.md)
