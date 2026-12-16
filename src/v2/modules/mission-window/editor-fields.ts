import type { Item, Panel } from './types.ts';

export const fields: Record<Panel, string[]> = {
    info: ['overlay', 'address', 'sharing', 'origin', 'creator', 'created', 'personnel', 'credits', 'category', 'source', 'patients'],
    situation: ['personnel', 'water', 'foam', 'pump'],
    help: ['vehicles', 'personnel', 'supplies', 'patients', 'prisoners', 'expansions', 'followups'],
    requirements: ['stations', 'expansions', 'vehicles', 'conditions'],
    missing: ['requirements', 'supplies'],
    aao: ['filters', 'list'],
    vehicles: ['distance', 'filters', 'list'],
    assigned: ['requests', 'scene', 'driving'],
    selection: ['summary', 'response', 'list'],
    patients: ['summary', 'list'],
    care: ['summary', 'list'],
    prisoners: ['summary', 'list'],
    log: ['messages', 'reply'],
    actions: ['list'],
    shortcuts: [],
    dispatch: ['dispatch', 'next', 'alliance', 'firstResponder', 'suggest', 'clear'],
};

export const titleCase = (key: string) => key[0].toUpperCase() + key.slice(1);
export function ordered(item: Item) {
    if (item.panel === 'assigned' && item.group) return [item.group];
    // The response choice exists only where the panel enables SimModus controls.
    const keys = item.panel === 'selection' && !item.simMode ? fields.selection.filter(key => key !== 'response') : fields[item.panel];
    return [...new Set([...(item.order ?? []).filter(key => keys.includes(key)), ...keys])];
}
