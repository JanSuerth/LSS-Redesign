// Reply templates of the SimModus mission window (#156 step 3), ported from v1 validSimTemplates and fillSimTemplate
// (src/layout/19-sim-mission-tools.js lines 8-16 and 631-661). Both are pure: they read the model and the text only
// and leave the page untouched.

import { secondsOf, type readSimModel } from './model.ts';

export const placeholders = ['mission', 'address', 'progress', 'missing', 'remaining', 'patients',
    'my_vehicles_en_route', 'my_vehicles_on_scene', 'my_vehicles_total', 'arrival', 'first_arrival', 'last_arrival',
    'patients_with_open_needs', 'prisoners', 'affected_people'] as const;

interface ReplyTemplate {
    name: string;
    text: string;
}

/** Valid saved reply templates have up to 20 distinct names, each with a text of 1 to 500 characters. */
export function validTemplates(value: unknown): value is ReplyTemplate[] {
    return Array.isArray(value) && value.length <= 20
        && value.every((item: unknown): item is ReplyTemplate => {
            if (item === null || typeof item !== 'object' || Array.isArray(item) || Object.keys(item).length !== 2) return false;
            const template = item as Record<string, unknown>;
            return typeof template.name === 'string' && template.name.trim() === template.name && template.name.length > 0
                && template.name.length <= 60 && typeof template.text === 'string' && template.text.trim() === template.text
                && template.text.length > 0 && template.text.length <= 500;
        })
        && new Set(value.map(item => item.name)).size === value.length;
}

/**
 * Fills the variables of a reply template from the mission (v1 fillSimTemplate).
 */
export function fillTemplate(text: string, model: ReturnType<typeof readSimModel>) {
    const assigned = model.assigned.filter(vehicle => vehicle.own);
    const own = assigned.filter(vehicle => vehicle.driving);
    // The game's "[Verband]" or "[Alliance]" prefix says nothing in a reply to the alliance.
    const title = model.title.replace(/^\s*\[[^\]]+\]\s*/u, '');
    const times = own.flatMap(({ eta }) => {
        const seconds = secondsOf(eta);
        return seconds === undefined ? [] : [{ seconds, eta }];
    }).sort((a, b) => a.seconds - b.seconds);
    const arrival = times.at(-1)?.eta ?? '';
    const missing = model.needs.map(need => `${need.countText} ${need.label}`).join(', ');
    const progress = model.percent === undefined ? '' : `${model.percent} %`;
    const myVehicles = own.map(vehicle => vehicle.name).join(', ');
    const values: Record<string, string> = {
        einsatz: title,
        mission: title,
        ort: model.address,
        address: model.address,
        fortschritt: progress,
        progress,
        fehlt: missing,
        missing,
        restzeit: model.countdown,
        remaining: model.countdown,
        ankunft: arrival,
        arrival,
        patienten: String(model.patients.length),
        patients: String(model.patients.length),
        meine_fahrzeuge: myVehicles,
        my_vehicles: myVehicles,
        my_vehicles_en_route: myVehicles,
        my_vehicles_on_scene: assigned.filter(vehicle => !vehicle.driving).map(vehicle => vehicle.name).join(', '),
        my_vehicles_total: assigned.map(vehicle => vehicle.name).join(', '),
        first_arrival: times[0]?.eta ?? '',
        last_arrival: arrival,
        patients_with_open_needs: String(model.patients.filter(patient => patient.needs.length > 0).length),
        prisoners: String(model.prisoners),
        affected_people: model.care.affected === undefined ? '' : String(model.care.affected),
    };
    // Dutch names of the same variables.
    Object.assign(values, { inzet: values.einsatz, locatie: values.ort, voortgang: values.fortschritt, ontbreekt: values.fehlt,
        resterend: values.restzeit, aankomst: values.ankunft, mijn_voertuigen: values.meine_fahrzeuge });
    return text.replace(/\{([a-z_]+)\}/gu, (match, name) => (Object.hasOwn(values, name) ? values[name] : match));
}
