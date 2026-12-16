import { mentionButton } from './log-mentions.ts';
import { actionShortcut, actionGroup, actionRow, simActionFilters } from './action-row.ts';
import { previewElements, previewNode } from './editor-dom.ts';
import { actionKeys, orderedKeys } from './options.ts';
import type { Item, Text } from './types.ts';

export function sampleActions(doc: Document, item: Item, t: Text, scenario: string, sim = false) {
    const { element, button, search } = previewElements(doc);
    const list = element('div', 'mw-action-list');
    list.dataset.style = item.view ?? 'native';
    const enabled = (key: string) => !item.disabledOptions?.includes(key);
    const filters = element('div', 'mw-action-filters');
    if (enabled('search')) filters.append(search(t('actions.search'), ''));
    if (enabled('favorites')) filters.append(button('★ ' + t('option.favorites'), ''));
    if (filters.childElementCount) list.append(filters);

    const candidates = new Map<string, number>();
    let open = 0;
    const groups = new Map<string, HTMLElement>();
    for (const id of orderedKeys(actionKeys, item.columns)) {
        if (item.hiddenColumns?.includes(id)) continue;
        const done = id === 'share' && scenario === 'alliance';
        const unavailable = (['small', 'scheduled'].includes(scenario) && ['recall', 'requests', 'unitRecall', 'groupRecall'].includes(id))
            || (scenario === 'alliance' && id === 'finish');
        if ((done && !enabled('completed')) || (unavailable && (sim || !enabled('unavailable')))) continue;
        const key = actionGroup(id, sim);
        let group = groups.get(key);
        if (!group) {
            group = element('div', 'mw-action-group');
            const details = Object.assign(element('details'), { open: true });
            details.dataset.category = key;
            details.append(element('summary', '', t('actions.' + key)), group);
            groups.set(key, group);
            list.append(details);
        }
        const { row, state, trigger } = actionRow(doc, item, id, t);
        state.textContent = t('actions.' + (done ? 'done' : unavailable ? 'unavailable' : id === 'finish' ? 'paid' : 'available'));
        row.inert = true;
        trigger.disabled = done || unavailable;
        if (!trigger.disabled && (id === 'requests' || id === 'reload')) open++;
        candidates.set(id, Number(!trigger.disabled));
        group.append(row);
    }
    list.dataset.mwOpen = String(open);
    if (!groups.size) list.append(element('div', 'mw-empty', t('actions.none')));
    if (sim) simActionFilters(list, filters, item, t).select(candidates);
    return list;
}

export function sampleLog(doc: Document, key: string, t: Text, mentions: boolean) {
    const { element, button } = previewElements(doc);
    if (key === 'messages') {
        const list = previewNode(element('ul'), 'mission_replies');
        const [time, message] = t('editor.sampleMessages').split(' · ');
        const entry = element('li');
        entry.append(element('time', '', time), element('a', 'mw-log-author', t('editor.sampleCreator')), ': ', element('br'), message ?? '');
        if (mentions) {
            const mention = mentionButton(doc, t, t('editor.sampleCreator'));
            mention.inert = true;
            entry.prepend(mention);
        }
        list.append(entry);
        return list;
    }
    const reply = previewNode(element('div'), 'new_mission_reply');
    reply.inert = true;
    const chat = element('label', 'mission_reply_alliance_chat', t('editor.sampleChat'));
    chat.prepend(Object.assign(element('input'), { type: 'checkbox', checked: true }));
    const group = element('div', 'input-group mission_reply_content');
    const addon = element('div', 'input-group-addon');
    addon.append(button(t('editor.sampleSend'), 'btn btn-success'));
    group.append(element('input', 'form-control'), addon);
    reply.append(element('h4', '', t('editor.sampleReply')), chat, group);
    return reply;
}

export function sampleShortcuts(doc: Document, item: Item, t: Text) {
    const quick = Object.assign(doc.createElement('div'), { className: 'mw-quick', inert: true });
    for (const id of new Set(item.quick)) {
        const button = actionShortcut(doc, item, id, t);
        button.inert = true;
        quick.append(button);
    }
    if (!quick.childElementCount) quick.textContent = t('empty', { name: t('panel.shortcuts') });
    return quick;
}
