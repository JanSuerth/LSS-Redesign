import { actionGroup, actionRow, actionShortcut, category, simActionFilters } from './action-row.ts';
import { storeFor } from '../../core/storage.ts';
import { enabled, sources, targets, type Target } from './actions-native.ts';
import { actionStyle } from './actions-style.ts';
import { actionKeys, orderedKeys } from './options.ts';
import type { Item, Text } from './types.ts';

const multiple = new Set(['requests', 'unitRecall', 'groupRecall', 'distance']);

export function mountActions(doc: Document, body: HTMLElement, item: Item, t: Text, header: HTMLElement, footer: HTMLElement) {
    const store = storeFor(doc.location.hostname);
    const layout = doc.querySelector<HTMLSelectElement>('#mw-layout')?.value ?? 'native';
    const simMode = !!header.closest('.mw-stage[data-sim-mode]');
    const key = 'mission.actions.' + layout;
    const saved = store.get(key);
    const preferences = new Set(Array.isArray(saved) ? saved.filter(s => typeof s === 'string'
        && (actionKeys.includes(s) || Object.values(category).some(id => s === 'closed-' + id) || s === 'closed-open' || s === 'onlyFavorites')) : []);
    const option = (id: string) => !item.disabledOptions?.includes(id);
    const word = (id: string) => t('actions.' + id);
    const div = (className: string) => Object.assign(doc.createElement('div'), { className });
    const button = (textContent: string) => Object.assign(doc.createElement('button'), { type: 'button', textContent });
    const style = Object.assign(doc.createElement('style'), { textContent: actionStyle });
    doc.head.append(style);
    const native = body.querySelector<HTMLElement>('[data-field=list]');
    const empty = body.querySelector<HTMLElement>('.mw-empty');
    const wasHidden = empty?.hidden;
    if (empty) empty.hidden = !item.hidden?.includes('list');
    const list = div('mw-action-list');
    list.dataset.style = item.view ?? 'native';
    const quick = div('mw-quick');
    quick.setAttribute('role', 'group');
    quick.setAttribute('aria-label', t('option.position'));
    if (item.quickPosition === 'header') header.append(quick);
    if (item.quickPosition === 'footer') footer.append(quick);
    if (item.quickPosition === 'panel') {
        // Old saved layouts kept their shortcuts inside Actions.
        const slot = body.closest('#mw-area')?.querySelector<HTMLElement>('.mw-live[data-panel=shortcuts]');
        (slot ?? body).prepend(quick);
    }
    const dialog = doc.createElement('dialog');
    dialog.className = 'mw-action-options';
    doc.body.append(dialog);
    // Keep the game's controls connected, including controls used by other modules.
    native?.classList.add('mw-action-sources');
    const disclosure = !native && item.collapsed?.includes('list') && !item.hidden?.includes('list')
        ? doc.createElement('details') : null;
    if (disclosure) {
        disclosure.append(Object.assign(doc.createElement('summary'), { textContent: t('editor.labelList') }));
        body.append(disclosure);
    }
    const container = disclosure ?? (native?.parentElement?.matches('details') ? native.parentElement : body);
    container.append(list);
    list.hidden = !!item.hidden?.includes('list');
    const filters = div('mw-action-filters');
    const search = Object.assign(doc.createElement('input'), { type: 'search', placeholder: word('search') });
    search.setAttribute('aria-label', search.placeholder);
    search.oninput = filter;
    if (option('search')) filters.append(search);
    const favorites = button('★ ' + t('option.favorites'));
    favorites.onclick = () => update('onlyFavorites', !preferences.has('onlyFavorites'));
    if (option('favorites')) filters.append(favorites);
    if (filters.childElementCount) list.append(filters);
    const none = div('mw-empty');
    none.textContent = word('none');

    const groups = new Map<string, HTMLElement>();
    const entries = new Map<string, {
        row: HTMLElement; star: HTMLButtonElement; trigger: HTMLButtonElement; shortcut: HTMLButtonElement;
        state: HTMLElement; group: HTMLElement; available: number; done: boolean;
    }>();

    function update(id: string, value: boolean) {
        if (preferences.has(id) === value) return;
        if (value) preferences.add(id);
        else preferences.delete(id);
        store.set(key, [...preferences]);
        filter();
    }

    function groupFor(id: string) {
        let group = groups.get(id);
        if (!group) {
            group = div('mw-action-group');
            const details = doc.createElement('details');
            details.dataset.category = id;
            details.open = !preferences.has('closed-' + id);
            details.ontoggle = () => update('closed-' + id, !details.open);
            details.append(Object.assign(doc.createElement('summary'), { textContent: word(id) }), group);
            groups.set(id, group);
            list.append(details);
        }
        return group;
    }

    function completed(id: string) {
        return id === 'share' && !!doc.getElementById('new_mission_reply');
    }

    // Verify the exact live control again at the time of a deliberate press. Never substitute
    // the next available vehicle when a request or a recall disappears while the picker is open.
    function press(event: MouseEvent, id: string, choice: Target) {
        if (!event.isTrusted || event.defaultPrevented || completed(id)) return;
        if (!targets(doc, id).some(entry => entry.node === choice.node && entry.label === choice.label && entry.href === choice.href) || !enabled(choice.node)) return;
        // Respect the game's own confirmation. Some editions omit it on the paid link.
        if (id === 'finish' && !choice.node.dataset.confirm?.trim()
            && !doc.defaultView?.confirm(word('confirmFinish'))) return;
        if (dialog.open) dialog.close();
        choice.node.click();
    }

    function activate(event: MouseEvent, id: string, name: string) {
        if (!event.isTrusted || event.defaultPrevented || completed(id)) return;
        const choices = targets(doc, id);
        if (!multiple.has(id)) {
            if (choices[0]) press(event, id, choices[0]);
            return;
        }
        if (!choices.length) return;
        dialog.setAttribute('aria-label', name);
        dialog.replaceChildren(Object.assign(doc.createElement('strong'), { textContent: name }));
        for (const choice of choices) {
            if (!choice.label) continue;
            const select = button(choice.label);
            select.disabled = !enabled(choice.node);
            if (choice.node.matches('.active, .btn-success')) select.setAttribute('aria-current', 'true');
            select.onclick = e => press(e, id, choice);
            dialog.append(select);
        }
        const cancel = button(word('cancel'));
        cancel.onclick = () => dialog.close();
        dialog.append(cancel);
        dialog.showModal();
    }

    for (const id of orderedKeys(actionKeys, item.columns)) {
        const { row, trigger, star, state, name, label } = actionRow(doc, item, id, t);
        const shortcut = actionShortcut(doc, item, id, t);
        trigger.title = label;
        trigger.setAttribute('aria-label', label);
        trigger.onclick = shortcut.onclick = event => activate(event, id, name);
        star.onclick = () => update(id, !preferences.has(id));
        const group = groupFor(actionGroup(id, simMode));
        group.append(row);
        entries.set(id, { row, star, trigger, shortcut, state, group, done: false, available: 0 });
    }
    for (const id of new Set(item.quick)) {
        const entry = entries.get(id);
        if (entry) quick.append(entry.shortcut);
    }
    quick.hidden = !quick.childElementCount;
    const emptySlot = quick.closest('.mw-live[data-panel=shortcuts]')?.querySelector<HTMLElement>('.mw-empty');
    if (emptySlot) emptySlot.hidden = !quick.hidden;
    list.append(none);
    const sim = simMode ? simActionFilters(list, filters, item, t, filter) : null;

    function filter() {
        const onlyStars = option('favorites') && preferences.has('onlyFavorites');
        favorites.setAttribute('aria-pressed', String(onlyStars));
        const query = search.value.toLocaleLowerCase().trim();
        const candidates = new Map<string, number>();
        for (const [id, entry] of entries) {
            const favorite = preferences.has(id);
            const glyph = favorite ? '★' : '☆';
            if (entry.star.textContent !== glyph) entry.star.textContent = glyph;
            entry.star.setAttribute('aria-pressed', String(favorite));
            if (item.hiddenColumns?.includes(id) || (onlyStars && !favorite)) continue;
            const allowed = sim ? sim.allows(entry.done, !!entry.available)
                : entry.done ? option('completed') : entry.available || option('unavailable');
            if (allowed) candidates.set(id, entry.available);
        }
        const selected = sim?.select(candidates);
        const active = new Set<HTMLElement>();
        for (const [id, entry] of entries) {
            entry.row.hidden = !candidates.has(id) || (selected && !selected(id))
                || !!query && !entry.row.textContent?.toLocaleLowerCase().includes(query);
            if (!entry.row.hidden) active.add(entry.group);
        }
        for (const group of groups.values()) group.parentElement!.hidden = !active.has(group);
        none.hidden = active.size > 0;
    }

    function refresh() {
        frame = 0;
        // Read availability before changing any button. Visibility checks require computed styles.
        const mapped = new Set<HTMLElement>();
        const labels = new Map<string, string>();
        let open = 0;
        for (const [id, entry] of entries) {
            const choices = targets(doc, id);
            for (const choice of choices) mapped.add(choice.node);
            entry.done = completed(id);
            const countRequests = simMode && id === 'requests';
            const available = countRequests ? choices.filter(choice => enabled(choice.node)).length
                : Number(!entry.done && choices.some(choice => enabled(choice.node)));
            entry.available = available;
            if (simMode && !list.hidden && !item.hiddenColumns?.includes(id) && (countRequests || id === 'reload')) {
                open += available;
            }
            const status = word(entry.done ? 'done' : !entry.available ? 'unavailable' : id === 'finish' ? 'paid' : 'available');
            const detail = id === 'distance' ? choices.find(c => c.node.matches('.btn-success,.active'))?.label
                : id === 'finish' ? choices[0]?.label : multiple.has(id) ? choices.length : '';
            labels.set(id, detail ? status + ' · ' + detail : status);
        }
        if (simMode && list.dataset.mwOpen !== String(open)) list.dataset.mwOpen = String(open);
        // A game update may introduce an action shape we do not recognise. Keep the
        // original field accessible rather than hiding a control with no equivalent.
        if (native) {
            const controls = native.querySelectorAll<HTMLElement>('a,button,input,[role=button]');
            native.toggleAttribute('data-unmapped', [...controls].some(control => !mapped.has(control) && enabled(control)));
        }
        for (const [id, entry] of entries) {
            const status = labels.get(id)!;
            if (entry.state.textContent !== status) entry.state.textContent = status;
            if (entry.trigger.disabled === !!entry.available) entry.trigger.disabled = entry.shortcut.disabled = !entry.available;
        }
        filter();
    }

    let frame = 0;
    refresh();
    const observer = new MutationObserver(records => {
        if (frame) return;
        for (const record of records) {
            const node = record.target;
            if (!(node instanceof Element) || list.contains(node) || quick.contains(node) || dialog.contains(node)) continue;
            if (node.matches(sources) || node.closest('[id^="mission_reload_request_"],#mission_finish_now_btn')
                || [...record.addedNodes, ...record.removedNodes].some(n => n instanceof Element && (n.matches(sources) || n.querySelector(sources)))) {
                frame = requestAnimationFrame(refresh);
                break;
            }
        }
    });
    observer.observe(doc.getElementById('iframe-inside-container') ?? doc.body, {
        attributes: true, attributeFilter: ['class', 'hidden', 'disabled', 'aria-disabled', 'aria-hidden', 'style', 'href'],
        childList: true, subtree: true,
    });
    return () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        style.remove();
        list.remove();
        disclosure?.remove();
        quick.remove();
        dialog.remove();
        native?.classList.remove('mw-action-sources');
        native?.removeAttribute('data-unmapped');
        if (empty) empty.hidden = !!wasHidden;
    };
}
