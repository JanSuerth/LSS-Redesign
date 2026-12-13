# LSS-Redesign

[English](../../../README.md) · [Deutsch](../de/README.md) · [Nederlands](README.md)

Een Tampermonkey-userscript voor de kaart, de inzetlijst en inzetvensters in Meldkamerspel, MissionChief, Leitstellenspiel en andere regionale edities.

## Installatie en updates

Installeer [Tampermonkey](https://www.tampermonkey.net/). Kies één installatiescript, bevestig de installatie in Tampermonkey en laad het spel opnieuw.

- [Stable](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) installeert nu v1. Met automatische updates biedt Tampermonkey hier de eerste stabiele v2 aan. Bevestig de update als daarom wordt gevraagd.
- [Beta](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/lss-redesign-beta.user.js) vervangt v1 door de testversie van v2. Tampermonkey toont **LSS-Redesign (Beta)**. Als de link tijdens de publicatie nog niet werkt, vind je het script op de [releasepagina van de bèta](https://github.com/JanSuerth/LSS-Redesign/releases/tag/beta).

v2 neemt de instellingen van v1 niet over. Bij de eerste start heeft v2 een verbinding met GitHub nodig. Als de download mislukt, opent het spel zonder redesign.

Tampermonkey gebruikt het installatieadres voor automatische updates van het installatiescript. In v2 kies je via **LSSR → Redesign → Updatekanaal** de ondertekende modules voor alle edities. De keuze geldt zodra je de pagina opnieuw laadt. Het installatieadres blijft gelijk. Zolang v2 Stable ontbreekt, blijft Beta actief.

**Gebruik je al de bèta?** Importeer bij 2.0.3 of 2.0.4 de vaste Beta-link eenmalig om updates van het installatiescript te activeren. Maak bij 2.0.2 eerst per editie een back-up en schakel **LSS-Redesign v2** uit. Importeer het nieuwe installatiescript en herstel de back-ups.

## Instellingen en updates in v1

Onder **Weergave** → **Instellingen** schakel je drie onderdelen apart: **Redesign** (kleuren, vlakken en effecten van de spelelementen), **Lay-out** (verplaatst of groepeert elementen, bijvoorbeeld **Kaartindeling met zijbalk** vanaf 992 pixels) en **Functies** (extra functies zoals First Responder). Elk onderdeel heeft eigen schakelaars. In het Tampermonkey-menu zet **Kaartindeling** alles aan, houdt **Alleen stijl** de redesign zonder lay-out en zet **Oorspronkelijke weergave** alles uit. De lay-out volgt het kleurenschema van het spel en bewaart je instellingen per speladres.

Ondertekende lay-outupdates komen via GitHub Pages. Kies **Spelpagina met de nieuwe lay-out laden** wanneer de knop verschijnt. Tampermonkey werkt het installatiescript afzonderlijk bij. In het [wijzigingsoverzicht](../../../CHANGELOG.md) hebben beide onderdelen een eigen geschiedenis.

## Bijdragen

- [Meld een probleem of stel een wijziging voor](https://github.com/JanSuerth/LSS-Redesign/issues/new/choose). Nederlands en andere talen zijn welkom. Een korte Engelse samenvatting helpt als dat lukt.
- Bekijk de [open issues](https://github.com/JanSuerth/LSS-Redesign/issues) en de [handleiding voor bijdragers](../../../CONTRIBUTING.md) voor taken en pull requests.
- Vermeld de hostnaam van je spelversie in bugmeldingen. Gebruik voorbeeldgegevens of scherm spelersnamen, inzetlocaties, ID's en inloggegevens af. [Beveiligingsmeldingen](../../../SECURITY.md)
