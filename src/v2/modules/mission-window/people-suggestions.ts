import { featureOn } from '../../core/modules.ts';
import { storeFor } from '../../core/storage.ts';
import { readSimModel } from '../sim/model.ts';
import { planSimVehicles } from '../sim/plan.ts';
import type { Item, Text } from './types.ts';

export interface Need { label: string; amount: number }

export function suggestionScopes(doc: Document, item: Item) {
    const enabled = featureOn(storeFor(doc.location.hostname), 'vehicleSuggestion');
    return (scope: 'all' | 'group' | 'single') => enabled && (!item.peopleSuggestions || item.peopleSuggestions.includes(scope));
}

export function suggestions(doc: Document, item: Item, t: Text, result: HTMLElement) {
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
            const { picks, open } = planSimVehicles(model, doc.location.hostname, wanted());
            let count = 0;
            for (const { vehicle: { box } } of picks) {
                if (!box.isConnected || box.checked || !box.matches('#mission-form input.vehicle_checkbox[type=checkbox]:enabled')) continue;
                box.click();
                if (box.checked) count++;
            }
            const unresolved = count < picks.length || open.some(entry => entry.unknown || entry.afterPicks > 0);
            result.textContent = t('native.added', { count }) + (unresolved ? ' · ' + t('native.unresolved') : '');
        });
        return button;
    };
}
