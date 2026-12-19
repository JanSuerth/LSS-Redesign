// Mission layouts have their own per-edition store. Only layout data crosses the sharing boundary (#237).
import type { Store } from '../../core/storage.ts';
import { simFrame } from './editor-model.ts';
import { builtins } from './builtins.ts';
import { panels, type Group, type Layout, type Panel, type Text, type Tree } from './types.ts';

export const presetsKey = 'mission.presets';
const bundled = ['native', 'sim', 'compact', 'overview'];
const personalLimit = 30;
const nameLimit = 60;
const maxBytes = 256 * 1024;
export const maxImportBytes = maxBytes * 2;
const codePrefix = 'LSSR-M1-';

interface Presets {
    version: 1;
    active: string;
    personal: Layout[];
    order: string[];
    list: boolean;
}

const record = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const cleanName = (value: string) => value.normalize('NFC').replace(/\s+/gu, ' ').trim();
const sameName = (a: string, b: string) => cleanName(a).toLowerCase() === cleanName(b).toLowerCase();
const validName = (name: unknown): name is string =>
    typeof name === 'string' && name.length <= nameLimit && !!cleanName(name) && !/\p{Cc}/u.test(name);
const keyPattern = /^[a-z0-9_.-]{1,64}$/iu;
const dimension = /^(?:auto|\d{1,5}(?:\.\d+)?(?:fr|px|%))$/u;
const strings = (list: unknown, limit: number, pattern?: RegExp): list is string[] =>
    Array.isArray(list) && list.length <= limit && list.every(v =>
        typeof v === 'string' && v.length <= 80 && (!pattern || pattern.test(v)));

/** Rebuild the allowed tree instead of spreading input from local storage, backups or a shared file. */
function readTree(root: unknown): Tree | null {
    const placed = new Set<Panel>();
    const groupIds = new Set<string>();
    const assigned = new Set<string>();
    let budget = 96;
    function parse(node: unknown, depth: number, tabs: number): Tree | null {
        if (!record(node) || depth > 16 || --budget < 0) return null;
        const { kind } = node;
        if (kind === 'panel') {
            const panel = panels.find(id => id === node.panel);
            if (!panel || (placed.has(panel) && !['info', 'help', 'missing', 'assigned'].includes(panel))) return null;
            placed.add(panel);
            const item: Tree = { kind, panel };
            if (panel === 'assigned') {
                const group = node.group;
                if (group === 'requests' || group === 'scene' || group === 'driving') item.group = group;
                else if (group !== undefined) return null;
                for (const id of item.group ? [item.group] : ['requests', 'scene', 'driving']) {
                    if (assigned.has(id)) return null;
                    assigned.add(id);
                }
            }
            if (node.simMode === true && ['vehicles', 'selection', 'aao', 'dispatch'].includes(panel)) item.simMode = true;
            if (node.view !== undefined) {
                if (typeof node.view !== 'string' || !keyPattern.test(node.view)) return null;
                item.view = node.view;
            }
            const { patientGroup, patientSummary, patientSearch, patientProgress, patientTransport } = node;
            if (patientGroup === 'single' || patientGroup === 'group' || patientGroup === 'auto') item.patientGroup = patientGroup;
            if (patientSummary === 'always' || patientSummary === 'auto' || patientSummary === 'never') item.patientSummary = patientSummary;
            if (patientSearch === 'visible' || patientSearch === 'toggle' || patientSearch === 'hidden') item.patientSearch = patientSearch;
            if (patientProgress === 'bar' || patientProgress === 'both' || patientProgress === 'percent') item.patientProgress = patientProgress;
            if (patientTransport === 'status' || patientTransport === 'locate' || patientTransport === 'open') item.patientTransport = patientTransport;
            for (const key of ['groupThreshold', 'summaryThreshold'] as const) {
                const limit = node[key];
                if (typeof limit === 'number' && Number.isInteger(limit) && limit >= 1 && limit <= 99999) item[key] = limit;
            }
            for (const key of ['peopleSuggestions', 'peopleColumns', 'peopleHidden', 'peopleCollapsed'] as const) {
                const list = node[key];
                if (list === undefined) continue;
                if (!strings(list, 32, keyPattern)) return null;
                item[key] = [...new Set(list)];
            }
            if (typeof node.requestAutoOpen === 'boolean') item.requestAutoOpen = node.requestAutoOpen;
            if (typeof node.confirmRecall === 'boolean') item.confirmRecall = node.confirmRecall;
            const { quickPosition, frMode, buttonStyle, aaoColumns, styles } = node;
            if (quickPosition === 'off' || quickPosition === 'header' || quickPosition === 'footer' || quickPosition === 'panel') item.quickPosition = quickPosition;
            if (frMode === 'separate' || frMode === 'split' || frMode === 'primary' || frMode === 'share') item.frMode = frMode;
            if (buttonStyle === 'labels' || buttonStyle === 'icons' || buttonStyle === 'mixed' || buttonStyle === 'text' || buttonStyle === 'both') item.buttonStyle = buttonStyle;
            if (typeof aaoColumns === 'number' && Number.isInteger(aaoColumns) && aaoColumns > 0 && aaoColumns <= 12) item.aaoColumns = aaoColumns;
            if (record(styles)) {
                item.styles = {};
                for (const id of ['suggest', 'clear', 'dispatch', 'next', 'alliance', 'firstResponder']) {
                    const value = styles[id];
                    if (value === 'icons' || value === 'text' || value === 'both') item.styles[id] = value;
                }
            }
            const { clearMode, suggestMode, status, templateMode } = node;
            if (clearMode === 'now' || clearMode === 'confirm' || clearMode === 'undo') item.clearMode = clearMode;
            if (suggestMode === 'add' || suggestMode === 'preview') item.suggestMode = suggestMode;
            if (status === 'native' || status === 'square') item.status = status;
            if (templateMode === 'select' || templateMode === 'menu' || templateMode === 'shortcuts') item.templateMode = templateMode;
            for (const key of ['aaoExpanded', 'groupAAO', 'groupByType', 'scheduledForecast', 'forecast', 'estimate', 'replyAbove', 'templatesBelow', 'hideTemplates'] as const) {
                if (typeof node[key] === 'boolean') item[key] = node[key];
            }
            for (const key of ['hidden', 'collapsed', 'order', 'assignedColumns', 'assignedHidden', 'columns', 'hiddenColumns', 'disabledOptions', 'quick'] as const) {
                const list = node[key];
                if (list === undefined) continue;
                if (!strings(list, 80, keyPattern)) return null;
                item[key] = [...new Set(list)];
            }
            return item;
        }
        if (kind !== 'row' && kind !== 'column' && kind !== 'tabs') return null;
        const { children, edge } = node;
        if (kind === 'tabs' && ++tabs > 2) return null;
        if (!Array.isArray(children) || !children.length || children.length > 96) return null;
        const group: Group = { kind, children: [] };
        for (const child of children) {
            const result = parse(child, depth + 1, tabs);
            if (!result) return null;
            group.children.push(result);
        }
        if (edge !== undefined) {
            if (edge !== 'top' && edge !== 'bottom' && edge !== 'left' && edge !== 'right') return null;
            group.edge = edge;
        }
        const { tabGroupId, tabIds, initial, tabMode, modes, measured, limits } = node;
        if (tabGroupId !== undefined) {
            if (typeof tabGroupId !== 'string' || !keyPattern.test(tabGroupId) || groupIds.has(tabGroupId)) return null;
            groupIds.add(tabGroupId);
            group.tabGroupId = tabGroupId;
        }
        if (tabIds !== undefined) {
            if (!strings(tabIds, children.length, keyPattern) || new Set(tabIds).size !== children.length) return null;
            group.tabIds = [...tabIds];
        }
        if (initial !== undefined) {
            if (typeof initial !== 'number' || !Number.isInteger(initial) || initial < 0 || initial >= children.length) return null;
            group.initial = initial;
        }
        if (tabMode !== undefined) {
            if (tabMode !== 'icons' && tabMode !== 'labels' && tabMode !== 'both' && tabMode !== 'individual') return null;
            group.tabMode = tabMode;
        }
        if (modes !== undefined) {
            if (!Array.isArray(modes) || modes.length > children.length ||
                modes.some(v => v !== 'icons' && v !== 'labels' && v !== 'both' && v !== 'responsive')) return null;
            group.modes = [...modes];
        }
        if (measured !== undefined) {
            if (!Array.isArray(measured) || measured.length > children.length ||
                measured.some(v => !Number.isInteger(v) || v < 0 || v > 99999)) return null;
            group.measured = [...measured];
        }
        if (limits !== undefined) {
            if (!strings(limits, children.length, /^(?:auto|[1-9]\d{0,4}px)$/u)) return null;
            group.limits = [...limits];
        }
        for (const key of ['sizes', 'names', 'icons'] as const) {
            const list = node[key];
            if (list === undefined) continue;
            if (!strings(list, children.length, key === 'sizes' ? dimension : undefined)) return null;
            if (key === 'sizes' && list.some(value => value !== 'auto' && parseFloat(value) < 0.01)) return null;
            group[key] = [...list];
        }
        return group;
    }
    return parse(root, 0, 0);
}

function readLayout(raw: unknown, id: string): Layout | null {
    if (!record(raw) || !validName(raw.name)) return null;
    const root = readTree(raw.root);
    if (!root || (raw.navigation !== 'footer' && raw.navigation !== 'header')) return null;
    const layout: Layout = { id, name: cleanName(raw.name), root, navigation: raw.navigation };
    // Before the layout marker, only the four SimModus fleet panels carried the flag.
    const fleetCount = (node: Tree): number => node.kind === 'panel' ? Number(!!node.simMode)
        : node.children.reduce((sum, child) => sum + fleetCount(child), 0);
    if (typeof raw.simMode === 'boolean') layout.simMode = raw.simMode;
    else if (fleetCount(root) === 4 && simFrame(root)) layout.simMode = true;
    return new TextEncoder().encode(JSON.stringify(layout)).length <= maxBytes ? layout : null;
}

export function normalizePresets(value: unknown): Presets {
    const state: Presets = { version: 1, active: 'native', personal: [], order: [], list: false };
    const source = record(value) && value.version === 1 ? value : {};
    const valid = new Set(bundled);
    if (Array.isArray(source.personal)) {
        for (const raw of source.personal.slice(0, personalLimit)) {
            if (!record(raw) || typeof raw.id !== 'string' || !/^own-[\w-]{1,40}$/u.test(raw.id) || valid.has(raw.id)) continue;
            const layout = readLayout(raw, raw.id);
            if (!layout || state.personal.some(other => sameName(other.name, layout.name))) continue;
            state.personal.push(layout);
            valid.add(layout.id);
        }
    }
    if (typeof source.active === 'string' && valid.has(source.active)) state.active = source.active;
    if (Array.isArray(source.order)) {
        for (const id of source.order.slice(0, valid.size)) {
            if (typeof id === 'string' && valid.delete(id)) state.order.push(id);
        }
    }
    state.order.push(...valid);
    state.list = source.list === true;
    return state;
}

export function presets(store: Store) {
    return normalizePresets(store.get(presetsKey));
}

export function layouts(store: Store, t: Text): Layout[] {
    const state = presets(store);
    return [...builtins(t), ...state.personal].sort((a, b) => state.order.indexOf(a.id) - state.order.indexOf(b.id));
}

export function activeLayout(store: Store, t: Text): Layout {
    const { active, personal } = presets(store);
    const base = builtins(t);
    return personal.find(layout => layout.id === active) ?? base.find(layout => layout.id === active) ?? base[0];
}

export function activate(store: Store, id: string) {
    const state = presets(store);
    if (state.order.includes(id) && state.active !== id) store.set(presetsKey, { ...state, active: id });
}

export function nameConflict(store: Store, t: Text, name: string, except?: string) {
    return layouts(store, t).find(item => item.id !== except && sameName(item.name, name));
}

function suggestedName(store: Store, t: Text, suggestion: string, except?: string) {
    let proposed = suggestion.slice(0, nameLimit);
    if (!except) {
        const used = layouts(store, t);
        for (let index = 2; used.some(entry => sameName(entry.name, proposed)); index++) {
            const suffix = ' (' + index + ')';
            proposed = suggestion.slice(0, nameLimit - suffix.length) + suffix;
        }
    }
    return proposed;
}

export function askName(doc: Document, store: Store, t: Text, suggestion: string, except?: string) {
    const proposed = suggestedName(store, t, suggestion, except);
    const answer = doc.defaultView?.prompt(t('settings.name'), proposed);
    if (answer == null) return null;
    const name = cleanName(answer);
    if (!validName(name) || nameConflict(store, t, name, except)) {
        doc.defaultView?.alert(t('settings.invalidName', { max: nameLimit }));
        return null;
    }
    return name;
}

/** Save a single copy, preserving its position in the list. An import does not change the active choice. */
export function putLayout(doc: Document, store: Store, t: Text, layout: Layout, select: boolean): boolean {
    const state = presets(store);
    const index = state.personal.findIndex(item => item.id === layout.id);
    if (index < 0 && state.personal.length >= personalLimit) {
        doc.defaultView?.alert(t('settings.limit', { max: personalLimit }));
        return false;
    }
    const saved = readLayout(layout, index < 0 ? 'own-' + crypto.randomUUID() : layout.id);
    if (!saved || nameConflict(store, t, saved.name, saved.id)) {
        doc.defaultView?.alert(t('settings.invalid'));
        return false;
    }
    if (index < 0) {
        state.personal.push(saved);
        state.order.push(saved.id);
    } else state.personal[index] = saved;
    if (select) state.active = saved.id;
    store.set(presetsKey, state);
    return true;
}

export function saveDraft(doc: Document, store: Store, t: Text, draft: Layout, duplicate = false, quick = false): boolean {
    const original = presets(store).personal.find(layout => layout.id === draft.id);
    if (!duplicate && original) return putLayout(doc, store, t, { ...draft, name: original.name }, true);
    const suggestion = draft.name ? t('settings.copyName', { name: draft.name }) : t('settings.new');
    const name = quick ? suggestedName(store, t, suggestion) : askName(doc, store, t, suggestion);
    return name !== null && putLayout(doc, store, t, { ...draft, id: '', name }, true);
}

export function serializeLayout(layout: Layout, edition: string) {
    const safe = readLayout(layout, '');
    if (!safe) return null;
    const { name, root, navigation, simMode } = safe;
    const json = JSON.stringify({ format: 'lssr-mission', version: 1, edition, name, root, navigation, simMode });
    const data = new TextEncoder().encode(json);
    let bytes = '';
    for (let i = 0; i < data.length; i += 8192) bytes += String.fromCharCode(...data.subarray(i, i + 8192));
    return { json, code: codePrefix + btoa(bytes).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '') };
}

export function parseLayout(source: string): { layout: Layout; edition: string } | null {
    if (source.length > maxImportBytes) return null;
    try {
        let json = source.trim();
        if (json.startsWith(codePrefix)) {
            const data = atob(json.slice(codePrefix.length).replaceAll('-', '+').replaceAll('_', '/'));
            json = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(data, c => c.charCodeAt(0)));
        }
        const raw: unknown = JSON.parse(json);
        if (!record(raw) || raw.format !== 'lssr-mission' || raw.version !== 1) return null;
        const layout = readLayout(raw, '');
        return layout ? { layout, edition: typeof raw.edition === 'string' ? raw.edition : '' } : null;
    } catch {
        return null;
    }
}
