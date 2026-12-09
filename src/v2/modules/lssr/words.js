// The LSSR window's texts in the game's languages; English for any other.

/** @type {Record<string, Record<string, string>>} */
const words = {
    de: {
        item: 'LSSR', itemLabel: 'LSS-Redesign öffnen', title: 'LSS-Redesign', close: 'Schließen', move: 'Fenster verschieben',
        tabs: 'Bereiche', layout: 'Layout', redesign: 'Redesign', features: 'Features', backup: 'Sichern',
        panels: 'Panels', panelsHint: 'Ausgeblendete Panels kommen neben ein anderes Panel zurück.',
        reset: 'Standard-Layout wiederherstellen', resetDone: 'Standard-Layout wiederhergestellt.',
        noDesktop: 'Die Panels gibt es nur auf der Übersicht mit der Karte.',
        redesignSoon: 'Hier kannst du bald das Aussehen wählen.',
        featuresSoon: 'Hier kannst du bald Zusatzfunktionen ein- und ausschalten.',
        backupSoon: 'Hier kannst du bald deine Einstellungen und Layouts sichern und wiederherstellen.',
    },
    en: {
        item: 'LSSR', itemLabel: 'Open LSS-Redesign', title: 'LSS-Redesign', close: 'Close', move: 'Move window',
        tabs: 'Sections', layout: 'Layout', redesign: 'Redesign', features: 'Features', backup: 'Backup',
        panels: 'Panels', panelsHint: 'A hidden panel comes back beside another panel.',
        reset: 'Restore the default layout', resetDone: 'Default layout restored.',
        noDesktop: 'Panels exist only on the overview with the map.',
        redesignSoon: 'Soon you can choose the look here.',
        featuresSoon: 'Soon you can turn extra features on and off here.',
        backupSoon: 'Soon you can back up and restore your settings and layouts here.',
    },
    nl: {
        item: 'LSSR', itemLabel: 'LSS-Redesign openen', title: 'LSS-Redesign', close: 'Sluiten', move: 'Venster verplaatsen',
        tabs: 'Onderdelen', layout: 'Layout', redesign: 'Redesign', features: 'Functies', backup: 'Back-up',
        panels: 'Panelen', panelsHint: 'Een verborgen paneel komt terug naast een ander paneel.',
        reset: 'Standaardlayout herstellen', resetDone: 'Standaardlayout hersteld.',
        noDesktop: 'Panelen zijn er alleen op het overzicht met de kaart.',
        redesignSoon: 'Binnenkort kies je hier het uiterlijk.',
        featuresSoon: 'Binnenkort zet je hier extra functies aan en uit.',
        backupSoon: 'Binnenkort maak je hier een back-up van je instellingen en layouts.',
    },
};

/**
 * @param {Document} doc
 * @returns {(key: string) => string}
 */
export function wordsFor(doc) {
    const language = doc.documentElement.lang.toLowerCase().split(/[-_]/u)[0];
    const chosen = words[language] ?? words.en;
    return key => chosen[key] ?? words.en[key];
}
