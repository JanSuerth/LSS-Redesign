// Shared needs logic of the SimModus mission window (#156 step 1), ported from v1 (src/layout/13-mission-needs.js,
// 12-mission-details.js and 19-sim-mission-tools.js). Pure logic: nothing here touches the page except reading the
// element that is passed in. Editions are looked up by the main host of the game (editionOf), so a police host
// uses the data of its main edition; v1 read location.hostname through editionHost for the same effect.
import { editionOf } from '../../core/storage.ts';

type VehicleRequirement = [labels: string[], types: number[] | null];

/**
 * The vehicle types that can fill each named requirement in an edition (v1 missionVehicleTypes, 13-mission-needs.js
 * lines 3-138). Vehicle type IDs and eligibility differ by edition.
 * Reference: LSSM v4 extendedCallWindow/i18n, vehiclesByRequirement.
 */
export function vehicleTypes(hostname: string) {
    const fireEngines = [0, 1, 6, 7, 8, 9, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26,
        30, 37, 87, 88, 89, 90, 107, 119, 121, 163, 166, 167, 187, 188, 189];
    const germanRescueLabels = ['Rüstwagen', 'Rüstwagen oder HLF'];
    const typesByLabel = new Map<string, number[]>();
    const normalize = (label: string) => label.trim().replace(/\s+/gu, ' ').toLowerCase();
    const germanTypes: VehicleRequirement[] = [
        [['Löschfahrzeug', 'Löschfahrzeuge', 'Löschfahrzeug (LF)', 'Löschfahrzeuge (LF)'], fireEngines],
        [['Löschfahrzeug oder Rüstwagen'], [...fireEngines, 4, 47, 162]],
        [germanRescueLabels, [4, 30, 39, 47, 90, 162, 163]],
        [['Drehleiter', 'Drehleitern', 'Drehleiter (DLK 23)', 'Drehleitern (DLK 23)'], [2, 85]],
        [['ELW 1'], [3, 34, 78, 128, 129]],
        [['ELW 2'], [34, 78, 129]],
        [['ELW 1 (SEG)'], [59]],
        [['GW-Atemschutz'], [5, 48]],
        [['GW-Gefahrgut'], [27, 77]],
        [['GW-Messtechnik'], [12]],
        [['GW-Öl'], [10, 49]],
        [['Außenlastbehälter', 'Außenlastbehälter (allgemein)'], [96]],
        [['Schlauchwagen (GW-L2 Wasser oder SW)', 'Schlauchwagen (GW-L2 Wasser, SW 1000, SW 2000 oder Ähnliches)'],
            [11, 13, 14, 15, 16, 62, 101, 102, 143, 190, 191, 192]],
        [['RTW', 'Rettungswagen'], [28, 74, 97]],
        [['RTW oder KTW oder KTW-B'], [28, 38, 58, 74, 97]],
        [['FuStW', 'Funkstreifenwagen'], [32, 103]],
        [['FuStW (AP)'], [184]],
        [['Funkstreifenwagen (Dienstgruppenleitung)'], [103]],
        [['Funkstreifenwagen oder Polizeimotorrad', 'Funkstreifenwagen oder Polizeimotorräder'], [32, 95, 103]],
        [['Funkstreifenwagen oder Zivilstreifenwagen'], [32, 98, 103]],
    ];
    const dutchFireEngines = [0, 1, 6, 7, 8, 9, 12, 14, 15, 17, 50, 62, 90, 93, 133, 139, 142];
    const dutchRescueVehicles = [4, 51, 62];
    const dutchSurfaceRescue = ['Waterongevallenvoertuig / Oppervlaktereddingsteam', 'Waterongevallenvoertuigen / Oppervlaktereddingsteams'];
    const dutchFireOfficer = ['Officier van Dienst - Brandweer', 'Officieren van Dienst - Brandweer', 'OvD-B', "OvD-B's"];
    const usBattalionChief = ['Battalion chief unit', 'Battalion chief units'];
    const usPlatformTruck = ['Platform truck', 'Platform trucks'];
    const usHeavyRescue = ['Heavy Rescue Vehicle', 'Heavy Rescue Vehicles'];
    const usWaterTanker = ['Water Tanker', 'Water Tankers'];
    const editionTypes: Record<string, VehicleRequirement[]> = {
        'www.leitstellenspiel.de': germanTypes,
        'www.meldkamerspel.com': [
            [['Tankautospuit', 'Tankautospuiten'], dutchFireEngines],
            [['Tankautospuit (Terreinvaardig)', 'Tankautospuiten (Terreinvaardig)'], [6, 7, 8, 12, 14, 15]],
            [['Hulpverleningsvoertuig', 'Hulpverleningsvoertuigen'], dutchRescueVehicles],
            [['Tankautospuit of hulpverleningsvoertuig', 'Tankautospuiten of hulpverleningsvoertuigen'],
                [...dutchFireEngines, ...dutchRescueVehicles]],
            [['Redvoertuig', 'Redvoertuigen'], [2, 18]],
            [dutchFireOfficer, [3, 19]],
            [['Hoofd Officier van Dienst', 'Hoofd Officieren van Dienst', 'HOvD', "HOvD's"], [19]],
            [['AB'], [5, 27]],
            [['Slangenwagen, watertankwagen of gelijkwaardige haakarmbak'], [10, 29, 34, 45, 61, 68]],
            [['Commandowagen', 'Commandowagens'], [31, 32]],
            [['Verkenningseenheid', 'Verkenningseenheden'], [11]],
            [['Adviseur Gevaarlijke Stoffen', 'Adviseurs Gevaarlijke Stoffen'], [24]],
            [dutchSurfaceRescue, [33, 49, 50]],
            [['WOA', 'WOA of BA-RB'], [36, 67]],
            [['Crashtender', 'Crashtenders'], [41, 42, 43]],
            [['Schuimblusvoertuig', 'Schuimblusvoertuigen'], [41, 42, 43, 68, 69, 70]],
            [['Pompvoertuig', 'Pompvoertuigen'], [71, 72]],
            [['Noodhulpeenheid', 'Noodhulpeenheden'], [22, 25, 46, 47, 48, 59, 60, 75, 110, 111, 112]],
            [['Officier van Dienst - Politie', 'Officieren van Dienst - Politie'], [35]],
            [['Politiehelikopter', 'Politiehelikopters'], [28]],
            [['Hondengeleider', 'Hondengeleiders'], [47, 48]],
            [['ME Commandovoertuig', 'ME Commandovoertuigen'], [39]],
            [['ME Flexbus', 'ME Flexbussen'], [40]],
            [['DB-AV', 'DB Arrestantenvervoer', 'Dienstbus Arrestantenvervoer', 'Dienstbussen Arrestantenvervoer'], [58]],
            [['Ambulance', 'Ambulances'], [16, 52, 57, 63]],
            [['Verzorgingseenheid', 'Verzorgingseenheden'], [120, 121]],
            [['Natuurbrandbestrijding Vrachtwagen of Haakarmbak', 'Natuurbrandbestrijding Vrachtwagens of Haakarmbakken'], [88, 89]],
            [['DB-PC-LOG'], [124]],
            [['DB-TDV'], [129]],
            [['Voorlichter', 'Voorlichters'], [56]],
            // RC-BU-BRB has no known type id yet, so this row is listed without a count check.
            [['DB-BRB, RC-BU-BRB of BMH-BRB'], null],
        ],
        'www.missionchief.co.uk': [
            [['Fire engine', 'Fire engines'], [0, 1, 16, 17, 26, 37, 38, 47]],
            [['Fire Officer', 'Fire Officers'], [3, 15, 44, 77]],
            [['ICCU or Ambulance Control Unit', 'ICCU or Ambulance Control Units'], [15, 31, 44, 77]],
        ],
        'www.missionchief.com': [
            [['Firetruck', 'Firetrucks'], [0, 1, 13, 18, 30, 33, 48]],
            [usPlatformTruck, [2, 13, 100]],
            [['Firetruck or Platform Truck', 'Firetruck or Platform Trucks'], [0, 1, 13, 18, 30, 33, 48, 2, 100]],
            [usHeavyRescue, [4, 8, 18, 21, 28, 61, 67, 96, 97]],
            [usWaterTanker, [7, 33, 64, 65, 77, 78]],
            [usBattalionChief, [3, 12]],
            [['Mobile Command Vehicle', 'Mobile Command Vehicles'], [12]],
        ],
        'www.missionchief-australia.com': [
            [['Fire engine', 'Fire engines'], [0, 1, 12, 13, 19, 30, 55, 56, 59]],
            [['Support Vehicle', 'Support Vehicles'], [3, 11, 41]],
            [['MCV or SES Mobile Command'], [11, 41]],
        ],
        'www.operateur112.fr': [
            [['Chef de groupe ou VLHR', 'Chefs de groupe ou VLHR'], [3, 24]],
            [['véhicule poste de commandement', 'véhicules poste de commandement'], [11]],
        ],
        'www.operatore112.it': [
            [['Funzionario', 'Funzionari'], [2, 11]],
            [['UCL'], [11]],
        ],
        'www.centro-de-mando.es': [
            [['unidad de Mando y Comunicaciones', 'unidades de Mando y Comunicaciones'], [3, 11]],
            [['unidad de Mando', 'unidades de Mando'], [11]],
        ],
        'www.operacni-stredisko.cz': [
            [['VEA'], [3, 17]],
            [['Mobilní operační středisko', 'Mobilní operační střediska'], [17]],
        ],
        'www.operatorratunkowy.pl': [
            [['SLOp lub SLRr'], [3, 28]],
            [['samochód dowodzenia i łączności', 'samochody(-ów) dowodzenia i łączności'], [43, 11]],
        ],
        'www.hatakeskuspeli.com': [
            [['johtoauto', 'johtoautoa'], [3, 11]],
            [['johtokeskusauto', 'johtokeskusautot'], [11]],
        ],
        'www.nodsentralspillet.com': [
            [['Innsatsleder brann', 'Innsatsledere brann'], [3, 17]],
            [['Innsatsstøttebil', 'Innsatsstøttebiler'], [17]],
        ],
    };
    // Labels with a comma are trusted as one need only when listed here, with or without known types.
    const knownLabels = new Set<string>();
    for (const [labels, types] of editionTypes[editionOf(hostname)] ?? []) {
        for (const label of labels) {
            knownLabels.add(normalize(label));
            if (types) typesByLabel.set(normalize(label), [...new Set(types)]);
        }
    }
    return { typesByLabel, knownLabels, normalize, germanRescueLabels, dutchSurfaceRescue, dutchFireOfficer,
        usBattalionChief, usPlatformTruck, usHeavyRescue, usWaterTanker };
}

/**
 * The vehicle type ids each requirement label can mean, with exact types where the game's pages name them
 * (v1 simVehicleTypes, 19-sim-mission-tools.js).
 */
export function simVehicleTypes(hostname: string) {
    const { typesByLabel, normalize } = vehicleTypes(hostname);
    const exactByEdition: Record<string, [labels: string[], types: number[]][]> = {
        'www.missionchief.com': [
            [['Patrol car', 'Patrol cars'], [10]],
            [['Police Supervisor / Sheriff', 'Police Supervisors / Sheriffs'], [47]],
        ],
    };
    for (const [labels, types] of exactByEdition[editionOf(hostname)] ?? []) {
        for (const label of labels) if (!typesByLabel.has(normalize(label))) typesByLabel.set(normalize(label), types);
    }
    return { typesByLabel, normalize };
}

/**
 * The standard maximum crew of a vehicle type (v1 simCrewMax). Read from the game's vehicle data
 * (custom_personal_max, the same for every vehicle of a type); a player's per-vehicle change is not on the page.
 */
export function crewMax(hostname: string, typeId: number | string): number | undefined {
    const edition = editionOf(hostname);
    let table = crewTables.get(edition);
    if (!table) {
        table = new Map((crewData[edition] ?? '').split(',').filter(Boolean).map(pair => {
            const [type, max] = pair.split(':').map(Number);
            return [type, max] as const;
        }));
        crewTables.set(edition, table);
    }
    return table.get(Number(typeId));
}
const crewTables = new Map<string, Map<number, number>>();
const crewData: Record<string, string> = {
    'www.leitstellenspiel.de': '0:9,1:9,2:3,3:3,4:3,5:3,6:9,7:9,8:9,9:9,10:3,11:3,12:3,13:3,14:6,15:3,16:3,17:3,18:3,19:3,20:3,21:3,22:6,23:3,24:3,25:3,26:3,27:3,28:2,29:2,30:9,31:2,32:2,33:9,34:6,35:3,36:9,37:6,38:2,39:9,40:4,41:9,42:3,43:0,44:0,45:6,46:3,47:0,48:0,49:0,50:9,51:3,52:2,53:6,54:0,55:1,56:1,57:2,58:2,59:2,60:6,61:3,62:0,63:2,64:6,65:2,66:0,67:0,68:0,69:2,70:0,71:0,72:5,73:6,74:3,75:3,76:2,77:0,78:0,79:4,80:9,81:4,82:9,83:9,84:3,85:3,86:3,87:3,88:6,89:6,90:9,91:5,92:0,93:5,94:2,95:1,96:0,97:3,98:2,100:7,101:0,102:0,103:2,104:6,105:6,106:6,107:9,108:0,109:9,110:0,111:0,112:0,113:0,115:0,116:0,121:3,122:3,123:3,124:7,125:4,126:5,127:4,130:3,131:9,132:0,133:3,134:4,136:0,137:6,144:4,145:7,146:0,147:7,148:4,157:2,159:9,160:2,161:4,165:5,166:2,167:2,169:0,184:2',
    'www.missionchief.com': '0:6,2:3,3:3,4:4,5:3,6:3,7:3,8:4,9:6,10:2,12:6,13:6,14:5,15:2,16:6,17:4,18:6,19:2,20:6,21:5,22:0,24:7,25:6,26:4,29:2,30:5,31:3,33:6,34:12,35:5,39:2,41:3,47:2,50:3,55:2,59:3,61:3,62:2,64:3,65:0,79:2,87:4,90:4,92:0,93:0,97:0,107:2,116:0,126:2,129:0,130:0',
    'www.meldkamerspel.com': '0:2,1:9,2:3,3:1,4:3,5:3,6:9,7:7,9:5,10:9,11:4,12:9,14:7,15:5,16:2,17:7,18:3,19:1,20:4,21:9,22:2,23:4,24:2,25:2,26:3,27:0,28:3,29:0,30:2,31:3,32:0,33:6,34:3,35:1,36:0,37:4,38:1,39:4,40:8,41:3,42:3,44:2,45:0,46:1,47:2,48:2,49:9,50:9,51:0,52:1,56:1,57:1,58:2,59:2,60:2,61:0,62:7,63:1,64:8,65:4,66:6,67:0,68:3,69:0,70:0,71:0,72:0,73:4,74:0,75:2,76:1,77:6,78:4,79:6,80:3,81:2,82:1,84:4,85:3,86:9,87:1,88:2,89:0,90:7,91:0,92:9,94:2,98:2,99:2,100:6,101:8,102:2,103:3,104:2,105:2,108:2,109:2,113:2,114:2,115:2,116:2,117:2,118:0,120:4,121:0,122:4,123:0,124:1,125:3,126:3,127:0,129:3,130:3,131:3,132:3,133:7,134:0,135:6,136:0,137:6,138:0,139:7,141:0,142:7,143:6,144:2,145:1,146:2,147:2,148:2,149:0,150:2,151:8,153:6,154:0,155:6,156:0,158:6',
};

export function readCount(value: string) {
    return Number(value.replace(/[.,\s]/gu, ''));
}
export function nativeNeedsHeading(source: Element) {
    const heading = source.firstElementChild;
    if (!heading?.matches('b, strong')) return;
    const label = (heading.textContent ?? '').trim();
    const text = (source.textContent ?? '').trim();
    if (!label || !text.startsWith(label) || /\p{Nd}/u.test(label)) return;
    const rest = text.slice(label.length).trim().replace(/^[:：]\s*/u, '');
    // A standalone label and count can itself be a bold-faced requirement.
    if (/^\d+[\d.,\s]*[x×]?\s*\p{L}/iu.test(rest) ||
        (/[:：]$/u.test(label) && /^\p{L}/u.test(rest))) return heading;
}
export function parseNativeNeeds(source: Element) {
    const count = String.raw`\d+(?:[.,\u00a0\u202f ]\d{3})*`;
    const requirementPattern = new RegExp(
        String.raw`^(?:(${count})(?:\s*[x×]\s*|\s+)(\p{L}.*)|(\p{L}.*?)\s*[:：]\s*(${count}))$`,
        'iu',
    );
    const copy = source.cloneNode(true) as Element;
    nativeNeedsHeading(copy)?.remove();
    for (const lineBreak of copy.querySelectorAll('br')) lineBreak.replaceWith('\n');
    const text = (copy.textContent ?? '').replace(/^\s*[:：]\s*/u, '').replace(/[^\S\n]+/gu, ' ');
    const entries = text.split(/[;\n]|(?<!\d)\.|\.(?!\d)/u).flatMap(line => {
        const entries = [];
        let entry = '';
        // Commas can be part of a single requirement label.
        for (const fragment of line.split(/,(?!\d{3}(?:\D|$))/u).map(part => part.trim()).filter(Boolean)) {
            const match = requirementPattern.exec(fragment);
            // A count after a list of alternatives can belong to the whole list.
            const ambiguousAlternative = entry.includes(',') && /\boder\b/iu.test(match?.[3] ?? '');
            if (entry && (match?.[1] || (match?.[4] && requirementPattern.test(entry) && !ambiguousAlternative))) {
                entries.push(entry);
                entry = fragment;
            } else {
                entry = entry ? `${entry}, ${fragment}` : fragment;
            }
        }
        if (entry) entries.push(entry);
        return entries;
    });
    return entries.map(entry => {
        const match = requirementPattern.exec(entry);
        if (!match) return;
        const [, leadingCount, leadingLabel, trailingLabel, trailingCount] = match;
        const countText = leadingCount ?? trailingCount;
        const amount = readCount(countText);
        if (Number.isSafeInteger(amount)) return { label: leadingLabel ?? trailingLabel, amount, countText };
    });
}

/**
 * Reads the needs from the mission page (the game's own #missing_text, v1 refresh in 13-mission-needs.js).
 * LSS-Manager v4 replaces the native alert with its own UI, marked by data-raw-html; as in v1 nothing is read then
 * (enhanced is true) and the manager's alert stays as it is.
 * Fragments that are not a count and a label (a trailing sentence, a link) are left out, as v1's readers did.
 */
export function parseNeeds(root: ParentNode) {
    const notice = root instanceof Element && root.matches('#missing_text') ? root : root.querySelector('#missing_text');
    if (!notice) return { enhanced: false, vehicles: [], personnel: [] };
    if (notice.hasAttribute('data-raw-html')) return { enhanced: true, vehicles: [], personnel: [] };
    const vehicleSource = notice.querySelector(':scope > [data-requirement-type="vehicles"]');
    const staffSource = notice.querySelector(':scope > [data-requirement-type="personnel"]');
    // v1 reads the personnel list only when it carries a heading (a bold label); the vehicle list always.
    return {
        enhanced: false,
        vehicles: vehicleSource ? parseNativeNeeds(vehicleSource).filter(entry => entry !== undefined) : [],
        personnel: staffSource && nativeNeedsHeading(staffSource) ? parseNativeNeeds(staffSource).filter(entry => entry !== undefined) : [],
    };
}
