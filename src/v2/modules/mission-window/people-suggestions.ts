import { featureOn } from '../../core/modules.ts';
import { storeFor } from '../../core/storage.ts';
import { readSimModel } from '../sim/model.ts';
import { planSimVehicles } from '../sim/plan.ts';
import type { Item, Text } from './types.ts';

export interface Need { label: string; amount: number; patient?: HTMLElement }

// Keep assignments across layout changes while the native checkboxes and cards survive.
const claims = new WeakMap<HTMLInputElement, Need>();

export function suggestionScopes(doc: Document, item: Item) {
    const enabled = featureOn(storeFor(doc.location.hostname), 'vehicleSuggestion');
    return (scope: 'all' | 'group' | 'single') => enabled && (!item.peopleSuggestions || item.peopleSuggestions.includes(scope));
}

export function suggestions(doc: Document, item: Item, t: Text, result: HTMLElement, needsOf?: (card: HTMLElement) => Need[]) {
    const store = storeFor(doc.location.hostname);
    const allowed = suggestionScopes(doc, item);
    return (scope: 'all' | 'group' | 'single', wanted: () => Need[]) => {
        if (!allowed(scope)) return null;
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-xs btn-default mwp-suggest';
        button.textContent = t('people.' + (scope === 'all' ? 'suggestAll' : 'suggest'));
        button.dataset.scope = scope;
        button.addEventListener('click', event => {
            if (!event.isTrusted || event.defaultPrevented || !featureOn(store, 'vehicleSuggestion')) return;
            const model = readSimModel(doc);
            model.vehicles = model.vehicles.filter(({ box }) => /^\d+$/u.test(box.getAttribute('vehicle_type_id') ?? ''));
            const needs = wanted();
            if (needsOf) {
                // A checked vehicle can cover one patient. Reconsider claims inside the
                // requested group together, and release them when a need disappears.
                const requested = new Set(needs.map(need => need.patient));
                for (const vehicle of model.vehicles) {
                    const claim = claims.get(vehicle.box);
                    if (!claim?.patient) continue;
                    const card = claim.patient;
                    if (vehicle.checked && card.isConnected && !requested.has(card)
                        && needsOf(card).some(need => need.label === claim.label)) vehicle.disabled = true;
                    else claims.delete(vehicle.box);
                }
            }
            const { picks, open, types } = planSimVehicles(model, doc.location.hostname, needs);
            let count = 0;
            for (const { vehicle: { box } } of picks) {
                if (!box.isConnected || box.checked || !box.matches('#mission-form input.vehicle_checkbox[type=checkbox]:enabled')) continue;
                box.click();
                if (box.checked) count++;
            }
            if (needsOf) {
                // Match actual selections, including manual ones, in planner order.
                const selected = model.vehicles.filter(vehicle => !vehicle.disabled && vehicle.box.checked);
                const order = types.map(({ types }, index) => ({ types, need: needs[index] }))
                    .sort((a, b) => (a.types?.length ?? 0) - (b.types?.length ?? 0));
                for (const { types, need } of order) {
                    const vehicle = selected.find(v => !claims.has(v.box) && types?.includes(v.typeId));
                    if (vehicle) claims.set(vehicle.box, need);
                }
            }
            const unresolved = count < picks.length || open.some(entry => entry.unknown || entry.afterPicks > 0);
            result.textContent = t('native.added', { count }) + (unresolved ? ' · ' + t('native.unresolved') : '');
        });
        return button;
    };
}
