// The LSSR window's texts in the game's languages; English for any other.

/** @type {Record<string, Record<string, string>>} */
const words = {
    de: {
        item: 'LSSR', itemLabel: 'LSS-Redesign öffnen', title: 'LSS-Redesign', close: 'Schließen', move: 'Fenster verschieben',
        tabs: 'Bereiche', layout: 'Layout', redesign: 'Redesign', features: 'Features', backup: 'Sichern',
        panels: 'Panels', panelsHint: 'Ausgeblendete Panels kommen neben ein anderes Panel zurück.',
        noDesktop: 'Die Panels gibt es nur auf der Übersicht mit der Karte.',
        redesignSoon: 'Hier kannst du bald das Aussehen wählen.',
        featuresSoon: 'Hier kannst du bald Zusatzfunktionen ein- und ausschalten.',
        backupSoon: 'Hier kannst du bald deine Einstellungen und Layouts sichern und wiederherstellen.',
        layouts: 'Layouts', builtIn: 'Fertige Layouts', own: 'Eigene Layouts', noOwn: 'Noch keine eigenen Layouts.',
        'preset.native': 'Spiel-Standard', 'preset.map-tabs': 'Karte groß + Tabs', 'preset.three-columns': 'Drei Spalten',
        'preset.missions-wide': 'Einsatzliste groß', apply: 'Anwenden', applied: '„{name}“ angewendet.',
        more: 'Weitere Aktionen für „{name}“', overwrite: 'Mit aktuellem überschreiben', rename: 'Umbenennen', remove: 'Löschen',
        saveCurrent: '+ Aktuelles Layout speichern', name: 'Name', save: 'Speichern', cancel: 'Abbrechen',
        saved: '„{name}“ gespeichert.', overwritten: '„{name}“ überschrieben.', renamed: 'Umbenannt in „{name}“.',
        confirmRemove: '„{name}“ löschen?', removed: '„{name}“ gelöscht.', defaultName: 'Mein Layout',
        exportTitle: 'Sichern', exportHint: 'Eine Datei mit deinem Layout, deinen eigenen Layouts und den Fensterpositionen für diese Spielversion.',
        export: 'Sicherung herunterladen', importTitle: 'Wiederherstellen', importFile: 'Sicherungsdatei',
        importWindows: 'Fensterpositionen übernehmen', importButton: 'Wiederherstellen',
        importHint: 'Ersetzt dein Layout und deine eigenen Layouts.',
        importSummary: 'Enthält: Layout, {count} eigene Layouts, Fensterpositionen für {windows} Fensterarten.',
        importDone: 'Sicherung wiederhergestellt.', importV1: 'Dateien aus Version 1 lassen sich nicht importieren.',
        importEdition: 'Diese Sicherung gehört zu {edition}, nicht zu dieser Spielversion.',
        importBroken: 'Die Datei ist keine Sicherung von LSS-Redesign v2.',
    },
    en: {
        item: 'LSSR', itemLabel: 'Open LSS-Redesign', title: 'LSS-Redesign', close: 'Close', move: 'Move window',
        tabs: 'Sections', layout: 'Layout', redesign: 'Redesign', features: 'Features', backup: 'Backup',
        panels: 'Panels', panelsHint: 'A hidden panel comes back beside another panel.',
        noDesktop: 'Panels exist only on the overview with the map.',
        redesignSoon: 'Soon you can choose the look here.',
        featuresSoon: 'Soon you can turn extra features on and off here.',
        backupSoon: 'Soon you can back up and restore your settings and layouts here.',
        layouts: 'Layouts', builtIn: 'Ready-made layouts', own: 'Own layouts', noOwn: 'No own layouts yet.',
        'preset.native': 'Game default', 'preset.map-tabs': 'Large map + tabs', 'preset.three-columns': 'Three columns',
        'preset.missions-wide': 'Large mission list', apply: 'Apply', applied: '“{name}” applied.',
        more: 'More actions for “{name}”', overwrite: 'Overwrite with current', rename: 'Rename', remove: 'Delete',
        saveCurrent: '+ Save current layout', name: 'Name', save: 'Save', cancel: 'Cancel',
        saved: '“{name}” saved.', overwritten: '“{name}” overwritten.', renamed: 'Renamed to “{name}”.',
        confirmRemove: 'Delete “{name}”?', removed: '“{name}” deleted.', defaultName: 'My layout',
        exportTitle: 'Back up', exportHint: 'One file with your layout, your own layouts and the window positions for this game edition.',
        export: 'Download backup', importTitle: 'Restore', importFile: 'Backup file',
        importWindows: 'Restore window positions', importButton: 'Restore',
        importHint: 'Replaces your layout and your own layouts.',
        importSummary: 'Contains: layout, {count} own layouts, window positions for {windows} window types.',
        importDone: 'Backup restored.', importV1: 'Files from version 1 cannot be imported.',
        importEdition: 'This backup belongs to {edition}, not to this game edition.',
        importBroken: 'This file is not an LSS-Redesign v2 backup.',
    },
    nl: {
        item: 'LSSR', itemLabel: 'LSS-Redesign openen', title: 'LSS-Redesign', close: 'Sluiten', move: 'Venster verplaatsen',
        tabs: 'Onderdelen', layout: 'Layout', redesign: 'Redesign', features: 'Functies', backup: 'Back-up',
        panels: 'Panelen', panelsHint: 'Een verborgen paneel komt terug naast een ander paneel.',
        noDesktop: 'Panelen zijn er alleen op het overzicht met de kaart.',
        redesignSoon: 'Binnenkort kies je hier het uiterlijk.',
        featuresSoon: 'Binnenkort zet je hier extra functies aan en uit.',
        backupSoon: 'Binnenkort maak je hier een back-up van je instellingen en layouts.',
        layouts: 'Layouts', builtIn: 'Kant-en-klare layouts', own: 'Eigen layouts', noOwn: 'Nog geen eigen layouts.',
        'preset.native': 'Standaard van het spel', 'preset.map-tabs': 'Grote kaart + tabs', 'preset.three-columns': 'Drie kolommen',
        'preset.missions-wide': 'Grote meldingenlijst', apply: 'Toepassen', applied: '“{name}” toegepast.',
        more: 'Meer acties voor “{name}”', overwrite: 'Overschrijven met huidige', rename: 'Hernoemen', remove: 'Verwijderen',
        saveCurrent: '+ Huidige layout opslaan', name: 'Naam', save: 'Opslaan', cancel: 'Annuleren',
        saved: '“{name}” opgeslagen.', overwritten: '“{name}” overschreven.', renamed: 'Hernoemd naar “{name}”.',
        confirmRemove: '“{name}” verwijderen?', removed: '“{name}” verwijderd.', defaultName: 'Mijn layout',
        exportTitle: 'Back-up maken', exportHint: 'Eén bestand met je layout, je eigen layouts en de vensterposities voor deze spelversie.',
        export: 'Back-up downloaden', importTitle: 'Herstellen', importFile: 'Back-upbestand',
        importWindows: 'Vensterposities herstellen', importButton: 'Herstellen',
        importHint: 'Vervangt je layout en je eigen layouts.',
        importSummary: 'Bevat: layout, {count} eigen layouts, vensterposities voor {windows} soorten vensters.',
        importDone: 'Back-up hersteld.', importV1: 'Bestanden uit versie 1 kunnen niet worden geïmporteerd.',
        importEdition: 'Deze back-up hoort bij {edition}, niet bij deze spelversie.',
        importBroken: 'Dit bestand is geen back-up van LSS-Redesign v2.',
    },
};

/**
 * @param {Document} doc
 * @returns {(key: string, values?: Record<string, string | number>) => string}
 */
export function wordsFor(doc) {
    const language = doc.documentElement.lang.toLowerCase().split(/[-_]/u)[0];
    const chosen = words[language] ?? words.en;
    return (key, values = {}) => (chosen[key] ?? words.en[key]).replace(/\{(\w+)\}/gu, (whole, name) => String(values[name] ?? whole));
}
