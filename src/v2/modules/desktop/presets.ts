// Layout presets (#172): the built-in ones, and the player's own, stored per edition with a name. Pure data, without
// the DOM, so the LSSR window and the export can use them alike.
import { defaultPreset, sanitize, type Node, type PanelId, type Stack } from './layout.ts';

export interface OwnPreset {
    id: string;
    name: string;
    tree: Node;
}

const stack = (panels: PanelId[], active = 0): Stack => ({ type: 'stack', panels, active });

/** Built-in presets, in the order the Layout tab lists them. Their names are in locales/*.yml under `lssr.preset`. */
export const builtInPresets = [
    { id: 'native', tree: () => defaultPreset() },
    { id: 'map-tabs', tree: () => ({ type: 'split', direction: 'row', shares: [2, 1],
        children: [stack(['map']), stack(['missions', 'buildings', 'chat', 'radio'])] }) },
    { id: 'three-columns', tree: () => ({ type: 'split', direction: 'row', shares: [1, 2, 1], children: [
        stack(['missions', 'buildings']),
        stack(['map']),
        { type: 'split', direction: 'column', shares: [1, 1], children: [stack(['chat']), stack(['radio'])] },
    ] }) },
    { id: 'missions-wide', tree: () => ({ type: 'split', direction: 'row', shares: [2, 1], children: [
        stack(['missions']),
        { type: 'split', direction: 'column', shares: [1, 1, 1], children: [stack(['chat']), stack(['radio']),
            stack(['buildings', 'map'])] },
    ] }) },
] as const satisfies readonly { id: string; tree: () => Node }[];

/** Longest name of an own preset; longer ones are cut. */
export const nameLength = 40;
/** Most own presets kept; a stored list with more is cut. */
export const presetLimit = 30;

/**
 * Own presets from storage or a backup file. Anything this version cannot read is left out, so a damaged entry never
 * breaks the others. Trees are checked against every panel id, not only this page's: a preset keeps a panel this
 * page lacks.
 */
export function readPresets(value: unknown, known: ReadonlySet<PanelId>): OwnPreset[] {
    if (!value || typeof value !== 'object') return [];
    const stored = value as { version?: unknown; presets?: unknown };
    if (stored.version !== 1) return [];
    const list = stored.presets;
    if (!Array.isArray(list)) return [];
    const result: OwnPreset[] = [];
    const ids = new Set<string>();
    for (const entry of list.slice(0, presetLimit)) {
        if (!entry || typeof entry !== 'object') continue;
        const { id, name, tree } = entry as Record<string, unknown>;
        if (typeof id !== 'string' || !/^[\w-]{1,40}$/u.test(id) || ids.has(id)) continue;
        if (typeof name !== 'string' || !name.trim()) continue;
        const checked = sanitize(tree, known);
        if (!checked) continue;
        ids.add(id);
        result.push({ id, name: cleanName(name), tree: checked });
    }
    return result;
}

export function cleanName(name: string) {
    return name.replace(/\s+/gu, ' ').trim().slice(0, nameLength);
}

/** A new id that none of the presets has. */
export function newId(presets: readonly OwnPreset[]): string {
    const taken = new Set(presets.map(preset => preset.id));
    let id: string;
    do id = `own-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`; while (taken.has(id));
    return id;
}
