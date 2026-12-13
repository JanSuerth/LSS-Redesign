// What one module offers another on the same page, such as the desktop's panels for the LSSR window. A module asks
// for a service by name and gets it as soon as it is there, whatever order the modules start in.

/** @type {Map<string, unknown>} */
const services = new Map();
/** @type {Map<string, Array<(service: unknown) => void>>} */
const waiting = new Map();

/**
 * @param {string} name
 * @param {unknown} service
 */
export function provide(name, service) {
    services.set(name, service);
    for (const callback of waiting.get(name) ?? []) callback(service);
    waiting.delete(name);
}

/**
 * Calls back with the service once it is provided; a module that never starts on this page never calls back.
 * @param {string} name
 * @param {(service: unknown) => void} callback
 */
export function use(name, callback) {
    if (services.has(name)) callback(services.get(name));
    else waiting.set(name, [...(waiting.get(name) ?? []), callback]);
}
