import type { Item, Text } from './types.ts';

export const availableColumns = ['check', 'status', 'vehicle', 'time', 'station'];
export const dispatchKeys = ['suggest', 'clear', 'dispatch', 'next', 'alliance', 'firstResponder'];
export const actionKeys = ['reload', 'help', 'share', 'recall', 'finish', 'requests', 'unitRecall', 'groupRecall', 'distance', 'load'];
export function orderedKeys(keys: string[], order?: string[]) {
    return [...new Set([...(order ?? []).filter(key => keys.includes(key)), ...keys])];
}

/** Extra presentation choices live on the panel instance, independent of global feature switches. */
export function addPanelSettings(doc: Document, section: HTMLElement, item: Item, t: Text, change: (action: () => void) => void) {
    const label = (name: string) => t('option.' + name);
    const line = (name: string) => {
        const node = Object.assign(doc.createElement('label'), { className: 'mwe-line', textContent: label(name) });
        section.append(node);
        return node;
    };
    function flag(name: string, value: boolean, update: (value: boolean) => void) {
        const input = Object.assign(doc.createElement('input'), { type: 'checkbox', checked: value });
        input.onchange = () => change(() => update(input.checked));
        line(name).append(input);
    }
    function choose<T extends string>(name: string, current: T, options: readonly T[], update: (value: T) => void) {
        const select = doc.createElement('select');
        for (const value of options) {
            select.append(Object.assign(doc.createElement('option'), { value, textContent: label(value), selected: value === current }));
        }
        select.onchange = () => change(() => update(options[select.selectedIndex]));
        line(name).append(select);
    }
    function toggle(list: string[] | undefined, id: string, value: boolean) {
        const set = new Set(list);
        if (value) set.add(id);
        else set.delete(id);
        return [...set];
    }
    function switches(keys: string[]) {
        for (const key of keys) flag(key, !item.disabledOptions?.includes(key),
            value => { item.disabledOptions = toggle(item.disabledOptions, key, !value); });
    }
    function columns(keys: string[]) {
        const ordered = orderedKeys(keys, item.columns);
        ordered.forEach((key, index) => {
            const row = doc.createElement('div');
            row.className = 'mwe-line';
            const check = Object.assign(doc.createElement('input'), { type: 'checkbox', checked: !item.hiddenColumns?.includes(key), disabled: key === 'check' });
            check.onchange = () => change(() => { item.hiddenColumns = toggle(item.hiddenColumns, key, !check.checked); });
            const field = doc.createElement('label');
            field.append(check, ' ' + label(key));
            row.append(field);
            for (const delta of [-1, 1]) {
                const move = Object.assign(doc.createElement('button'), { type: 'button', textContent: delta < 0 ? '↑' : '↓',
                    disabled: !ordered[index + delta], title: label(key) + ' · ' + t(delta < 0 ? 'editor.up' : 'editor.down') });
                move.setAttribute('aria-label', move.title);
                move.onclick = () => change(() => {
                    ordered.splice(index, 1);
                    ordered.splice(index + delta, 0, key);
                    item.columns = ordered;
                });
                row.append(move);
            }
            section.append(row);
        });
    }
    if (['aao', 'vehicles', 'selection', 'dispatch'].includes(item.panel)) {
        flag('simMode', !!item.simMode, value => { item.simMode = value; });
    }
    switch (item.panel) {
        case 'aao': {
            switches(['match', 'search', 'indicators', 'shortcuts', 'collapse']);
            if (item.view === 'table') {
                const count = Object.assign(doc.createElement('input'), { type: 'number', min: '1', max: '12', value: String(item.aaoColumns ?? 4) });
                count.onchange = () => {
                    if (count.value && count.reportValidity()) change(() => { item.aaoColumns = count.valueAsNumber; });
                };
                line('columns').append(count);
                flag('groups', !!item.groupAAO, v => { item.groupAAO = v; });
            }
            break;
        }
        case 'vehicles':
            switches(['search', 'matching', 'selected', 'available', 'organisation', 'travel']);
            columns(availableColumns);
            break;
        case 'dispatch':
            choose('fr', item.frMode ?? 'separate', ['separate', 'split', 'primary', 'share'] as const, v => { item.frMode = v; });
            choose('buttons', item.buttonStyle ?? 'labels', ['labels', 'icons', 'mixed'] as const, v => { item.buttonStyle = v; });
            if (item.buttonStyle === 'mixed') {
                for (const key of dispatchKeys) choose(key, item.styles?.[key] ?? 'both', ['icons', 'text', 'both'] as const,
                    v => { item.styles = { ...item.styles, [key]: v }; });
            }
            break;
        case 'actions':
            switches(['search', 'favorites', 'unavailable', 'completed']);
            choose('position', item.quickPosition ?? 'off', ['off', 'header', 'footer', 'panel'] as const, v => { item.quickPosition = v; });
            if (item.quickPosition && item.quickPosition !== 'off') {
                choose('buttons', item.buttonStyle ?? 'icons', ['icons', 'text', 'both'] as const, v => { item.buttonStyle = v; });
                for (const key of actionKeys) flag(key, !!item.quick?.includes(key), v => { item.quick = toggle(item.quick, key, v); });
            }
            columns(actionKeys);
            break;
        case 'selection':
            flag('groupByType', !!item.groupByType, v => { item.groupByType = v; });
            break;
    }
    if (item.panel === 'assigned' || item.panel === 'vehicles') {
        flag('scheduled', item.scheduledForecast !== false, value => { item.scheduledForecast = value; });
    }
}
