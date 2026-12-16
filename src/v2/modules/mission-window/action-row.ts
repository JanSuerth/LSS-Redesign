import type { Item, Text } from './types.ts';

export const icons: Record<string, string> = {
    reload: '↻', help: '?', share: '↗', recall: '↶', groupRecall: '⇤', finish: '⚑', requests: '☎', unitRecall: '↩', distance: '↔', load: '+',
};
export const category: Record<string, string> = {
    reload: 'mission', help: 'mission', finish: 'mission', share: 'alliance', recall: 'units', groupRecall: 'units', unitRecall: 'units',
    requests: 'radio', distance: 'vehicles', load: 'vehicles',
};

/** Shared markup only. Native targets and activation stay in the live window. */
export function actionRow(doc: Document, item: Item, id: string, t: Text) {
    const word = (key: string) => t('actions.' + key);
    const div = (className: string) => Object.assign(doc.createElement('div'), { className });
    const button = (textContent: string) => Object.assign(doc.createElement('button'), { type: 'button', textContent });
    const name = t('option.' + id);
    const description = word(id + 'Hint');
    const label = id === 'finish' ? name + ' · ' + word('paid') : name;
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
