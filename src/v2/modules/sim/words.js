// The SimModus parts' texts in the game's languages; English for any other.

/** @type {Record<string, { groups: string[], totals: string[][], radio: string[], vehicles: string }>} */
const words = {
    de: { groups: ['Disponierung erforderlich', 'Unterwegs, Bedarf offen', 'Bedarf erfüllt'], totals: [['Einsatz', 'Einsätze'], ['Patient', 'Patienten']],
        radio: ['Sprechwünsche', 'Meldungen'], vehicles: 'Fahrzeuge' },
    en: { groups: ['Dispatch needed', 'En route, needs open', 'Needs met'], totals: [['mission', 'missions'], ['patient', 'patients']],
        radio: ['Requests to speak', 'Messages'], vehicles: 'Vehicles' },
    nl: { groups: ['Alarmering nodig', 'Onderweg, behoefte open', 'Behoefte gedekt'], totals: [['inzet', 'inzetten'], ['patiënt', 'patiënten']],
        radio: ['Spraakaanvragen', 'Meldingen'], vehicles: 'Voertuigen' },
};

/** @param {Document} doc */
export function simWordsFor(doc) {
    return words[doc.documentElement.lang.toLowerCase().split(/[-_]/u)[0]] ?? words.en;
}
