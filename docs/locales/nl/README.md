# LSS-Redesign

[English](../../../README.md) · [Deutsch](../de/README.md) · [Nederlands](README.md)

Een Tampermonkey-userscript voor de kaart, de inzetlijst en inzetvensters in Meldkamerspel, MissionChief, Leitstellenspiel en andere regionale edities.

## Installatie en updates

1. Installeer [Tampermonkey](https://www.tampermonkey.net/).
2. Open het [installatiescript van LSS-Redesign](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) en bevestig de installatie.
3. Laad het speloverzicht opnieuw. Onder **Weergave** vind je de instellingen, beide versienummers en **Controleren op updates**.

Onder **Weergave** → **Instellingen** schakel je drie onderdelen apart: **Redesign** (kleuren, vlakken en effecten van de spelelementen), **Lay-out** (verplaatst of groepeert elementen, bijvoorbeeld **Kaartindeling met zijbalk** vanaf 992 pixels) en **Functies** (extra functies zoals First Responder). Elk onderdeel heeft eigen schakelaars. In het Tampermonkey-menu zet **Kaartindeling** alles aan, houdt **Alleen stijl** de redesign zonder lay-out en zet **Oorspronkelijke weergave** alles uit. De lay-out volgt het kleurenschema van het spel en bewaart je instellingen per speladres.

Ondertekende lay-outupdates komen via GitHub Pages. Kies **Spelpagina met de nieuwe lay-out laden** wanneer de knop verschijnt. Tampermonkey werkt het installatiescript afzonderlijk bij. In het [wijzigingsoverzicht](../../../CHANGELOG.md) hebben beide onderdelen een eigen geschiedenis.

## Bijdragen

- [Meld een probleem of stel een wijziging voor](https://github.com/JanSuerth/LSS-Redesign/issues/new/choose). Nederlands en andere talen zijn welkom. Een korte Engelse samenvatting helpt als dat lukt.
- Bekijk de [open issues](https://github.com/JanSuerth/LSS-Redesign/issues) en de [handleiding voor bijdragers](../../../CONTRIBUTING.md) voor taken en pull requests.
- Vermeld de hostnaam van je spelversie in bugmeldingen. Gebruik voorbeeldgegevens of scherm spelersnamen, inzetlocaties, ID's en inloggegevens af. [Beveiligingsmeldingen](../../../SECURITY.md)
