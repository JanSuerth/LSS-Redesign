// Reply templates of the SimModus mission window (#156 step 3), ported from v1 validSimTemplates and fillSimTemplate
// (src/layout/19-sim-mission-tools.js lines 8-16 and 631-661). Both are pure: they read the model and the text only
// and never touch the page. Behaviour is identical to v1; only the model type comes from model.js.

/**
 * Valid saved reply templates: up to 20 distinct names, each with a text of 1 to 500 characters (v1 validSimTemplates).
 * @param {unknown} value
 * @returns {value is { name: string, text: string }[]}
 */
export function validTemplates(value) {
    return Array.isArray(value) && value.length <= 20
        && value.every(item => item !== null && typeof item === 'object' && !Array.isArray(item)
            && Object.keys(item).length === 2
            && typeof item.name === 'string' && item.name.trim() === item.name && item.name.length > 0 && item.name.length <= 60
            && typeof item.text === 'string' && item.text.trim() === item.text && item.text.length > 0 && item.text.length <= 500)
        && new Set(value.map(item => item.name)).size === value.length;
}

/**
 * Fills the variables of a reply template from the mission (v1 fillSimTemplate).
 * @param {string} text
 * @param {ReturnType<typeof import('./model.js').readSimModel>} model
 */
export function fillTemplate(text, model) {
    const own = model.assigned.filter(vehicle => vehicle.own && vehicle.driving);
    // The game's "[Verband]" or "[Alliance]" prefix says nothing in a reply to the alliance.
    const title = model.title.replace(/^\s*\[[^\]]+\]\s*/u, '');
    const arrival = own.map(vehicle => vehicle.eta).filter(Boolean).sort().at(-1) ?? '';
    const missing = model.needs.map(need => `${need.countText} ${need.label}`).join(', ');
    const progress = model.percent === undefined ? '' : `${model.percent} %`;
    const myVehicles = own.map(vehicle => vehicle.name).join(', ');
    /** @type {Record<string, string>} */
    const values = {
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
    };
    // Dutch names of the same variables.
    Object.assign(values, { inzet: values.einsatz, locatie: values.ort, voortgang: values.fortschritt, ontbreekt: values.fehlt,
        resterend: values.restzeit, aankomst: values.ankunft, mijn_voertuigen: values.meine_fahrzeuge });
    return text.replace(/\{([a-z_]+)\}/gu, (match, name) => (Object.hasOwn(values, name) ? values[name] : match));
}
