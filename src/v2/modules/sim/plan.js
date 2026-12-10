// Vehicle planner of the SimModus mission window (#156 step 3), ported from v1 planSimVehicles
// (src/layout/19-sim-mission-tools.js lines 588-632). Pure: it reads the model and returns what would fit. It ticks
// nothing; a later step decides what to do with the picks.
//
// Deliberate differences from v1:
// - The game host is a parameter (`hostname`, mapped by editionOf inside simVehicleTypes) instead of a global.
// - The picks carry the vehicle `key` as well as the model's vehicle entry, so callers can pass plain ids around.
import { simVehicleTypes } from './needs.js';

/**
 * Plans the vehicles for the open vehicle requirements: vehicles the player already picked count first, then the
 * nearest free vehicles in the game's order. Picks nothing; returns what fits.
 * @param {ReturnType<typeof import('./model.js').readSimModel>} model
 * @param {string} hostname The game host; police hosts use their main edition.
 * @param {{ label: string, amount: number }[]} [wanted] other needs than the mission's, such as its patients'
 */
export function planSimVehicles(model, hostname, wanted) {
    const { typesByLabel, normalize } = simVehicleTypes(hostname);
    const entries = (wanted ?? model.needs.filter(need => need.kind === 'vehicles')).map(need => {
        const types = typesByLabel.get(normalize(need.label));
        if (types || !wanted) return { ...need, types };
        // A patient's need names a vehicle type ("NEF"); take the free vehicles of that exact type.
        const byName = [...new Set(model.vehicles.filter(vehicle => normalize(vehicle.type) === normalize(need.label)).map(vehicle => vehicle.typeId))];
        return { ...need, types: byName.length ? byName : undefined };
    });
    /** @typedef {typeof model.vehicles[number]} Vehicle */
    /** @type {Set<Vehicle>} */
    const counted = new Set();
    /** @type {{ vehicle: Vehicle, key: string, label: string }[]} */
    const picks = [];
    const open = [];
    // Requirements with fewer vehicle types first, so a flexible one does not take a vehicle a strict one needs.
    for (const entry of entries.filter(entry => entry.types).sort((a, b) => (a.types?.length ?? 0) - (b.types?.length ?? 0))) {
        const types = entry.types ?? [];
        const fits = (/** @type {Vehicle} */ vehicle) => !counted.has(vehicle) && !vehicle.disabled && types.includes(vehicle.typeId);
        let left = entry.amount;
        for (const vehicle of model.vehicles) {
            if (left <= 0) break;
            if (vehicle.checked && fits(vehicle)) {
                counted.add(vehicle);
                left--;
            }
        }
        const afterSelection = left;
        for (const vehicle of model.vehicles) {
            if (left <= 0) break;
            if (vehicle.checked || !fits(vehicle)) continue;
            counted.add(vehicle);
            picks.push({ vehicle, key: vehicle.key, label: entry.label });
            left--;
        }
        open.push({ label: entry.label, afterSelection, afterPicks: left, unknown: false });
    }
    const unknown = entries.filter(entry => !entry.types).map(entry => ({ label: entry.label, afterSelection: entry.amount, afterPicks: entry.amount, unknown: true }));
    return { picks, open: [...open, ...unknown], types: entries };
}
