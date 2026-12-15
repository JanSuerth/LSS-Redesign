// Reply templates of the SimModus mission window (#156 step 3), ported from v1 validSimTemplates and fillSimTemplate
// (src/layout/19-sim-mission-tools.js lines 8-16 and 631-661). Both are pure: they read the model and the text only
// and leave the page untouched.

import type { readSimModel } from './model.ts';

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
    const own = model.assigned.filter(vehicle => vehicle.own && vehicle.driving);
    // The game's "[Verband]" or "[Alliance]" prefix says nothing in a reply to the alliance.
    const title = model.title.replace(/^\s*\[[^\]]+\]\s*/u, '');
    const arrival = own.map(vehicle => vehicle.eta).filter(Boolean).sort().at(-1) ?? '';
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
    };
    // Dutch names of the same variables.
    Object.assign(values, { inzet: values.einsatz, locatie: values.ort, voortgang: values.fortschritt, ontbreekt: values.fehlt,
        resterend: values.restzeit, aankomst: values.ankunft, mijn_voertuigen: values.meine_fahrzeuge });
    return text.replace(/\{([a-z_]+)\}/gu, (match, name) => (Object.hasOwn(values, name) ? values[name] : match));
}
