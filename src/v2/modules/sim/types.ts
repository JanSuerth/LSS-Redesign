// Mission type data of the SimModus mission window (#156 step 2), ported from v1 src/layout/19-sim-mission-tools.js
// (simMissionTypes, simMissionTypeKey, simCreditFactor, simChanceNames).
//
// Deliberate differences from v1:
// - The cache key is "lssr2:<edition>:missionTypes" (v1: "lssw-mission-types"), so v1 and v2 never share data.
// - One load per edition and day. v1's cross-window "loading" mark and 3 second wait are dropped: a second tab that
//   loads at the same time only costs one more same-origin request, and the code stays small.
// - It returns a promise that settles with the types or null; callers draw without it and never wait on it.
//   v1 returned undefined, null or the types synchronously and called a callback.
// - The credit factor reads only the page's own document (no window.top, v2 rule).
import { editionOf } from '../../core/storage.ts';

const day = 24 * 60 * 60 * 1000;
const version = 2;

interface MissionType {
    name: string;
    credits: number | null;
    chances: Record<string, number>;
    patientsMin: number;
    patients: number;
    expansions: number[];
    followups: number[];
    response?: Record<string, number>;
    personnel?: Record<string, number>;
    conditions?: Record<string, number>;
    categories?: string[];
    source?: string;
    prisoners?: [number, number];
}

type MissionTypes = Partial<Record<string, MissionType>>;

interface LoadOptions {
    hostname: string;
    fetch?: typeof fetch;
    storage?: Storage | null;
    now?: () => number;
}

/**
 * The mission type in the keys of the game's mission type list: "205", with its expansions "205/ab", or with an
 * overlay index "2-0" (v1 simMissionTypeKey).
 */
export function missionTypeKey({ typeId, overlays, overlayIndex }: { typeId: string; overlays: string; overlayIndex: string }) {
    if (!/^\d+$/u.test(typeId)) return '';
    if (/^[a-z]+$/u.test(overlays)) return `${typeId}/${overlays}`;
    return /^\d+$/u.test(overlayIndex) ? `${typeId}-${overlayIndex}` : typeId;
}

/** Cuts the game's list down to what the mission window shows (v1 fetchList). */
function reduce(list: unknown): MissionTypes | null {
    if (!Array.isArray(list)) return null;
    const integer = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value);
    const ids = (value: unknown) => Array.isArray(value) ? value.filter(integer) : [];
    const types: MissionTypes = {};
    const entries: readonly unknown[] = list;
    for (const entry of entries) {
        if (!entry || typeof entry !== 'object') continue;
        const item = entry as Record<string, unknown>;
        if (typeof item.id !== 'string') continue;
        const more = (item.additional ?? {}) as Record<string, unknown>;
        const chances: Record<string, number> = {};
        for (const [name, chance] of Object.entries(item.chances ?? {})) {
            if (typeof chance === 'number' && Number.isFinite(chance) && chance > 0 && chance < 100) chances[name] = chance;
        }
        const quantities = (raw: unknown) => Object.fromEntries(Object.entries(raw ?? {})
            .filter((pair): pair is [string, number] => integer(pair[1]) && pair[1] > 0));
        const response = quantities(item.requirements);
        const conditions = quantities(item.prerequisites);
        delete conditions.main_building; // Building type identifier, never a station count.
        const personnel = quantities(more.personnel_educations);
        for (const [service, count] of Object.entries(quantities(more))) {
            if (/^average_min_\w+_personnel$/u.test(service)) personnel[service] = count;
        }
        types[item.id] = {
            ...(Object.keys(response).length && { response }),
            ...(Object.keys(conditions).length && { conditions }),
            ...(Object.keys(personnel).length && { personnel }),
            ...(Array.isArray(item.mission_categories) && { categories: item.mission_categories.filter(c => typeof c === 'string') }),
            ...(typeof item.generated_by === 'string' && item.generated_by && { source: item.generated_by }),
            ...(integer(more.max_possible_prisoners) && { prisoners: [integer(more.min_possible_prisoners) ? more.min_possible_prisoners : 0, more.max_possible_prisoners] as [number, number] }),
            // The names are only needed for the links to other missions, which name their base types.
            name: /^\d+$/u.test(item.id) && typeof item.name === 'string' ? item.name : '',
            credits: typeof item.average_credits === 'number' && Number.isFinite(item.average_credits) ? item.average_credits : null,
            chances,
            patientsMin: integer(more.possible_patient_min) ? more.possible_patient_min : 0,
            patients: integer(more.possible_patient) ? more.possible_patient : 0,
            expansions: ids(more.expansion_missions_ids),
            followups: [...new Set([...ids(more.followup_missions_ids), ...ids(more.subsequent_missions_ids)])],
        };
    }
    return types;
}

/**
 * The game's mission type list (/einsaetze.json), cut down to what the mission window shows and kept in the
 * browser for a day per edition. Never blocking: draw first, then await this. A failed load resolves to null and
 * stores nothing, so the next page load tries again. Storage access that throws is ignored.
 * One load per edition and page, as in v1: later calls share its result, a failure included, so a window that redraws
 * never repeats the request. Calls with their own fetch or storage (tests) are not shared.
 */
export function loadMissionTypes(options: LoadOptions): Promise<MissionTypes | null> {
    if (options.fetch || options.storage !== undefined) return fetchMissionTypes(options);
    const edition = editionOf(options.hostname);
    let pending = loads.get(edition);
    if (!pending) {
        pending = fetchMissionTypes(options);
        loads.set(edition, pending);
    }
    return pending;
}

const loads = new Map<string, Promise<MissionTypes | null>>();

/** A remembered disclosure may reuse this page's load or a fresh cache, never start a request. */
export function reuseMissionTypes(hostname: string) {
    const edition = editionOf(hostname);
    if (loads.has(edition)) return true;
    const { types } = readCache({ hostname });
    if (!types) return false;
    loads.set(edition, Promise.resolve(types));
    return true;
}

function readCache({ hostname, storage, now = Date.now }: LoadOptions) {
    const key = `lssr2:${editionOf(hostname)}:missionTypes`;
    let store: Storage | null = null;
    try {
        store = storage === undefined ? globalThis.localStorage : storage;
    } catch {
        // Blocked storage: the list is loaded without a cache.
    }
    try {
        const saved = JSON.parse(store?.getItem(key) ?? 'null') as { version?: unknown; time?: unknown; types?: unknown } | null;
        if (saved?.version === version && Number(saved.time) > now() - day
            && saved.types && typeof saved.types === 'object') {
            // This cache version stores the output of reduce().
            return { key, store, types: saved.types as MissionTypes };
        }
    } catch {
        // An unreadable entry counts as no entry.
    }
    return { key, store, types: null };
}

async function fetchMissionTypes(options: LoadOptions): Promise<MissionTypes | null> {
    const { fetch: fetcher = globalThis.fetch, now = Date.now } = options;
    const { key, store, types: cached } = readCache(options);
    if (cached) return cached;
    try {
        const response = await fetcher('/einsaetze.json', { mode: 'same-origin', redirect: 'error' });
        const types = response.ok ? reduce(await response.json()) : null;
        if (!types) return null;
        try {
            store?.setItem(key, JSON.stringify({ version, time: now(), types }));
        } catch {
            // Full or blocked storage: the types still serve this page.
        }
        return types;
    } catch {
        return null;
    }
}

/**
 * The factor of a running credits event, as the game's top bar shows it ("x2" becomes "×2"), or ''
 * (v1 simCreditFactor, without the look at window.top).
 */
export function creditFactor(document: Document) {
    const text = (document.querySelector('.credit-modifier-event')?.textContent ?? '').replace(/\s+/gu, ' ').trim();
    const factor = /[x×]\s*(\d+(?:[.,]\d+)?)/iu.exec(text)?.[1] ?? /(\d+(?:[.,]\d+)?)\s*[x×]/iu.exec(text)?.[1];
    return factor ? `×${factor}` : '';
}

/**
 * Short vehicle names of the optional vehicles in the mission type list, per game edition (v1 simChanceNames).
 */
export function chanceNames(hostname: string): Record<string, string> {
    const names: Record<string, Record<string, string>> = {
        'www.leitstellenspiel.de': {
            battalion_chief_vehicles: 'ELW 1', civil_patrolcar: 'Zivilstreifenwagen', diver_units: 'GW-Taucher', firetrucks: 'LF',
            fwk: 'FwK', gwmess: 'GW-Mess', gwoil: 'GW-Öl', hazmat_dekon: 'Dekon-P', hazmat_vehicles: 'GW-Gefahrgut',
            heavy_rescue_vehicles: 'Rüstwagen', height_rescue_units: 'GW-Höhenrettung', helicopter: 'RTH', k9: 'DHuFüKW',
            mobile_air_vehicles: 'GW-A', mobile_command_vehicles: 'ELW 2', nef: 'NEF',
            oneof_police_patrol_or_motorcycle: 'FuStW oder Polizeimotorrad', patient_other_treatment: 'Tragehilfe',
            platform_trucks: 'Drehleiter', police_cars: 'FuStW', rettungstreppe: 'Rettungstreppe', thw_brmg_r: 'BRmG R',
            thw_lkw: 'THW-LKW', turboloescher: 'Turbolöscher', ulf: 'ULF', water_tankers: 'Schlauchwagen',
        },
        'www.meldkamerspel.com': {
            battalion_chief_vehicles: 'OvD-B', bike_police: 'Biketeam', boats: 'Bootaanhanger', coastal_helicopter: 'SAR-heli',
            diver_units: 'Waterongevallenvoertuig', elw3: 'Commandowagen', elw_airport: 'AFO/OSC', firetrucks: 'TS',
            gwmess: 'Verkenningseenheid', hazmat_vehicles: 'AGS', heavy_rescue_vehicles: 'Hulpverleningsvoertuig',
            mobile_air_vehicles: 'Adembeschermingsvoertuig', mobile_command_vehicles: 'HOVD', nef: 'MMT-arts', ovdp: 'OvD-P',
            platform_trucks: 'Hoogwerker', spokesman: 'Voorlichter', water_tankers: 'Slangenwagen',
        },
        'www.missionchief.com': {
            atv_carrier: 'Police ATV Trailer', battalion_chief_vehicles: 'Battalion Chief', fbi: 'FBI Unit', firetrucks: 'Firetruck',
            fwk: 'Fire Crane', hazmat_vehicles: 'HazMat', heavy_rescue_vehicles: 'Heavy Rescue', k9: 'K-9 Unit',
            mobile_air_vehicles: 'Mobile Air', mobile_command_vehicles: 'Mobile Command', platform_trucks: 'Platform Truck',
            police_cars: 'Police', water_tankers: 'Water Tanker',
        },
        'www.missionchief.co.uk': {
            battalion_chief_vehicles: 'Fire Officer', coastal_helicopter: 'Coastguard Helicopter', hazmat_vehicles: 'HazMat/CBRN',
            heavy_rescue_vehicles: 'Rescue Support Unit', k9: 'Dog Support Unit', kdow_orgl: 'Operational Team Leader',
            large_coastal_boat: 'ILB', mobile_air_vehicles: 'BA Support Unit', patient_critical_care: 'Critical Care',
            platform_trucks: 'Aerial Appliance', police_cars: 'Police', traffic_car: 'Traffic Car', water_tankers: 'Water Carrier',
        },
    };
    return names[editionOf(hostname)] ?? {};
}
