import { lineIcon } from './icons.ts';
import { sessionChoice } from './session-choice.ts';
import type { Item, Text } from './types.ts';

const icons: Record<string, string> = {
    reload: '↻', help: '?', share: '↗', recall: '↶', groupRecall: '⇤', finish: '⚑', requests: '☎', unitRecall: '↩', distance: '↔', load: '+',
};
export const category: Record<string, string> = {
    reload: 'mission', help: 'mission', finish: 'mission', share: 'alliance', recall: 'units', groupRecall: 'units', unitRecall: 'units',
    requests: 'radio', distance: 'vehicles', load: 'vehicles',
};

export function actionGroup(id: string, sim: boolean) {
    return sim && (id === 'requests' || id === 'reload') ? 'open' : category[id];
}

function actionLabel(id: string, t: Text) {
    const name = t('option.' + id);
    return id === 'finish' ? name + ' · ' + t('actions.paid') : name;
}

export function actionShortcut(doc: Document, item: Item, id: string, t: Text) {
    const label = actionLabel(id, t);
    const shortcut = doc.createElement('button');
    shortcut.type = 'button';
    shortcut.title = label;
    shortcut.dataset.mwAction = id;
    shortcut.setAttribute('aria-label', label);
    if (item.buttonStyle === 'text' || item.buttonStyle === 'labels') shortcut.textContent = label;
    else if (item.buttonStyle === 'both') shortcut.textContent = icons[id] + ' ' + label;
    else if (id === 'finish') {
        shortcut.textContent = '⚐';
        lineIcon(shortcut);
        const caption = Object.assign(doc.createElement('span'), { className: 'mw-finish-label', textContent: t('option.finish') + ' · ' });
        const price = Object.assign(doc.createElement('span'), { className: 'mw-coins', textContent: t('actions.paid') });
        shortcut.append(caption, price);
    } else {
        shortcut.textContent = icons[id];
        lineIcon(shortcut);
    }
    return shortcut;
}

/** Shared markup only. Native targets and activation stay in the live window. */
export function actionRow(doc: Document, item: Item, id: string, t: Text) {
    const word = (key: string) => t('actions.' + key);
    const div = (className: string) => Object.assign(doc.createElement('div'), { className });
    const button = (textContent: string) => Object.assign(doc.createElement('button'), { type: 'button', textContent });
    const name = t('option.' + id);
    const description = word(id + 'Hint');
    const label = actionLabel(id, t);
    const trigger = button(icons[id] + ' ' + label);
    const star = button('☆');
    star.title = t('option.favorites') + ' · ' + name;
    star.setAttribute('aria-label', star.title);
    const meta = div('mw-action-meta');
    const state = doc.createElement('small');
    meta.append(Object.assign(doc.createElement('strong'), { textContent: icons[id] + ' ' + name }),
        Object.assign(doc.createElement('small'), { textContent: description }), state);
    const row = div('mw-action-row');
    row.dataset.entry = id;
    if (!item.disabledOptions?.includes('favorites')) row.append(star);
    row.append(meta, trigger);
    trigger.dataset.mwAction = id;
    return { row, trigger, star, state, name, label };
}

/** Filter the existing rows in place. The editor uses the same controls without session state or listeners. */
export function simActionFilters(list: HTMLElement, filters: HTMLElement, item: Item, t: Text, change?: () => void) {
    const doc = list.ownerDocument;
    const rail = Object.assign(doc.createElement('div'), { className: 'mw-action-rail', inert: !change });
    rail.setAttribute('role', 'group');
    rail.setAttribute('aria-label', t('panel.actions'));
    const choice = (key: string) => change && sessionChoice(doc, 'actions-' + key);
    const group = choice('category');
    let active = group?.get() ?? 'all';
    function toggle(option: string, key: string) {
        if (item.disabledOptions?.includes(option)) return;
        const saved = choice(key);
        const button = Object.assign(doc.createElement('button'), { type: 'button', textContent: t('actions.' + key), inert: !change });
        button.dataset.filter = key;
        button.setAttribute('aria-pressed', String(saved?.get() !== '0'));
        if (change) button.onclick = () => {
            const on = button.getAttribute('aria-pressed') !== 'true';
            button.setAttribute('aria-pressed', String(on));
            saved?.set(on ? '1' : '0');
            change();
        };
        filters.append(button);
        return button;
    }
    const available = toggle('unavailable', 'onlyAvailable');
    const done = toggle('completed', 'showDone');
    if (!filters.parentElement && filters.childElementCount) list.prepend(filters);
    list.prepend(rail);
    const categories = ['all', 'open', 'radio', 'units', 'vehicles', 'alliance', 'mission'].map(id => {
        const button = doc.createElement('button');
        button.type = 'button';
        button.dataset.group = id;
        const badge = doc.createElement('b');
        button.append(t(id === 'all' ? 'option.all' : id === 'radio' ? 'option.requests' : 'actions.' + id), ' ', badge);
        if (change) button.onclick = () => {
            active = id;
            group?.set(id);
            change();
        };
        rail.append(button);
        return { id, button, badge };
    });
    return {
        allows(completed: boolean, enabled: boolean) {
            return completed ? done?.getAttribute('aria-pressed') === 'true'
                : enabled || available?.getAttribute('aria-pressed') === 'false';
        },
        // Count requests individually even though the row opens one shared vehicle picker.
        select(candidates: Map<string, number>) {
            const counts = new Map<string, number>();
            for (const [id, count] of candidates) {
                counts.set('all', (counts.get('all') ?? 0) + (count || 1));
                const key = actionGroup(id, true);
                counts.set(key, (counts.get(key) ?? 0) + (key === 'open' ? count : count || 1));
                if (id === 'requests') counts.set('radio', count || 1);
            }
            const selected = counts.get(active) ? active : 'all';
            for (const { id, button, badge } of categories) {
                const count = counts.get(id) ?? 0;
                const hidden = id !== 'all' && !count;
                if (hidden && doc.activeElement === button) categories[0].button.focus({ preventScroll: true });
                if (button.hidden !== hidden) button.hidden = hidden;
                const pressed = String(id === selected);
                if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
                if (badge.textContent !== String(count)) badge.textContent = String(count);
            }
            return (id: string) => selected === 'all' || (selected === 'radio' && id === 'requests')
                || (selected === actionGroup(id, true) && (selected !== 'open' || !!candidates.get(id)));
        },
    };
}
