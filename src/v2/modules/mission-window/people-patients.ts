import { progressDone, textOf } from '../sim/model.ts';
import { sessionChoice } from './session-choice.ts';
import { suggestions, type Need } from './people-suggestions.ts';
import type { Item, Text } from './types.ts';

const states = ['needs', 'stopped', 'running'] as const;
type State = typeof states[number];
const columns = ['name', 'status', 'progress', 'needs', 'details', 'transport'];

function requirements(card: HTMLElement): Need[] {
    const alert = [...card.querySelectorAll<HTMLElement>('.alert-danger, .alert-warning')]
        .find(node => !node.hidden && !node.classList.contains('hidden') && node.style.display !== 'none' && textOf(node));
    if (!alert) return [];
    return textOf(alert).replace(/^[^:：]*[:：]\s*/u, '').split(/\s*,\s*/u).filter(Boolean).map(label => ({ label, amount: 1, patient: card }));
}

function stateOf(card: HTMLElement, needs: Need[]): State {
    if (needs.length) return 'needs';
    if (card.querySelector('.progress-striped-inner-active')) return 'running';
    return card.querySelector('.progress-bar-danger') ? 'needs' : 'stopped';
}

/** Only an explicit vehicle link in a person's card can identify a matching FMS 5 request. */
function requestLink(doc: Document, card: HTMLElement) {
    const key = (node: Element) => /^\/vehicles\/(\d+)$/u.exec(node.getAttribute('href') ?? '')?.[1];
    const vehicles = new Set([...card.querySelectorAll('a[href^="/vehicles/"]')].map(key).filter(Boolean));
    if (vehicles.size !== 1) return;
    const matches = [...doc.querySelectorAll<HTMLAnchorElement>('.mw-live[data-panel=assigned] tr:has(.building_list_fms_5) a[href^="/vehicles/"]')]
        .filter(link => vehicles.has(key(link)));
    return matches.length === 1 ? matches[0] : undefined;
}

function reveal(link: HTMLElement) {
    for (let ancestor = link.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (ancestor.matches('.mw-tree [role=tabpanel][hidden]')) {
            const id = ancestor.getAttribute('aria-labelledby');
            if (id) link.ownerDocument.getElementById(id)?.click();
        }
        if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
    }
    const units = link.closest('.mw-units');
    units?.querySelector<HTMLButtonElement>('.mw-unit-heading[data-field=requests][aria-expanded=false]')?.click();
    const search = units?.querySelector<HTMLInputElement>('.mw-unit-filter');
    if (search?.value && link.closest('tr[data-mwa-hidden]')) {
        search.value = '';
        search.dispatchEvent(new Event('input'));
    }
    requestAnimationFrame(() => {
        if (!link.isConnected) return;
        link.scrollIntoView({ block: 'nearest' });
        link.focus();
    });
}

export function patients(doc: Document, body: HTMLElement, list: HTMLElement, item: Item, t: Text) {
    const label = (id: string) => t('people.' + id);
    const el = (className = 'mwp-line') => Object.assign(doc.createElement('div'), { className });
    const button = (text: string, press: () => void) => {
        const node = Object.assign(doc.createElement('button'), { type: 'button', textContent: text, className: 'btn btn-xs btn-default' });
        node.onclick = press;
        return node;
    };
    const custom = item.view === 'compact' || item.view === 'table';
    const order = [...new Set([...(item.peopleColumns ?? []), ...columns])].filter(key => columns.includes(key) && !item.peopleHidden?.includes(key));
    const toolbar = el();
    const counts = el();
    const heading = el('mwp-heading');
    const result = el('mwp-result');
    result.setAttribute('aria-live', 'polite');
    const suggest = suggestions(doc, item, t, result, requirements);
    const ui = el('mwp-controls');
    list.before(ui);
    const preference = doc.querySelector('.mw-stage[data-sim-mode]') ? sessionChoice(doc, 'patients-grouping') : null;
    const saved = preference?.get();
    let grouping = saved === 'group' ? true : saved === 'single' ? false : undefined;
    let filter: State | undefined;
    let expanded = false;
    const groups = new Map<string, { row: HTMLElement; toggle: HTMLButtonElement; cards: HTMLElement[] }>();
    const open = new Set<string>();
    const search = Object.assign(doc.createElement('input'), {
        type: 'search', placeholder: label('search'), className: 'form-control input-sm',
    });
    search.setAttribute('aria-label', label('search'));
    search.oninput = () => update();
    if (item.patientSearch === 'toggle') {
        search.hidden = true;
        const show = button('⌕', () => {
            search.hidden = !search.hidden;
            show.setAttribute('aria-expanded', String(!search.hidden));
            if (!search.hidden) search.focus();
            else { search.value = ''; update(); }
        });
        show.setAttribute('aria-label', label('search'));
        show.setAttribute('aria-expanded', 'false');
        toolbar.append(show);
    }
    if (item.patientSearch !== 'hidden') toolbar.append(search);
    const choose = (group: boolean) => {
        grouping = group;
        preference?.set(group ? 'group' : 'single');
        update();
    };
    const individual = button(label('single'), () => choose(false));
    const combined = button(label('group'), () => choose(true));
    toolbar.append(individual, combined);
    const cards = () => [...list.querySelectorAll<HTMLElement>('.mission_patient')];
    const all = suggest('all', () => cards().flatMap(requirements));
    if (all) toolbar.append(all);
    let details: HTMLButtonElement | undefined;
    if (custom && item.peopleCollapsed?.length) {
        details = button(label('details'), () => {
            expanded = !expanded;
            details?.setAttribute('aria-expanded', String(expanded));
            update();
        });
        details.setAttribute('aria-expanded', 'false');
        toolbar.append(details);
    }
    const distribution = el('mwp-distribution');
    const stats = states.map(state => {
        const select = button('', () => { filter = filter === state ? undefined : state; update(); });
        const bar = doc.createElement('i');
        bar.dataset.mwpState = state;
        distribution.append(bar);
        counts.append(select);
        return { select, state, bar };
    });
    const total = button('', () => { filter = undefined; update(); });
    counts.append(total, distribution);
    ui.append(toolbar, counts, result, heading);

    function updatePercent(wrapper: HTMLElement, bar: HTMLElement | null) {
        const done = bar && progressDone(bar);
        const mode = item.patientProgress ?? 'both';
        wrapper.toggleAttribute('data-mwp-completion', done != null);
        wrapper.toggleAttribute('data-mwp-percent', mode === 'percent' && done != null);
        let value = wrapper.querySelector<HTMLElement>('.mwp-percent');
        if (done == null || mode === 'bar') value?.remove();
        else {
            if (!value) {
                value = Object.assign(doc.createElement('span'), { className: 'mwp-percent label' });
                wrapper.append(value);
            }
            if (value.textContent !== done + '%') value.textContent = done + '%';
        }
    }
    function detailType(node: Element) {
        const text = textOf(node);
        return /transport|vervoer/iu.test(text) && !/zielklinik|destination|transportziel|bestemming/iu.test(text) ? 'transport' : 'details';
    }
    // A native small block can hold both the transport status and a destination. Split only
    // complete label pairs and keep the original nodes, including separators, for teardown.
    function patientDetails(card: HTMLElement) {
        const fields: HTMLElement[] = [];
        for (const block of card.querySelectorAll<HTMLElement>(':scope > small, :scope > .patient_detail')) {
            const pairs = [...block.querySelectorAll<HTMLElement>(':scope > .label-left')];
            const mixed = pairs.length > 1 && new Set(pairs.map(detailType)).size > 1;
            if (block.hasAttribute('data-mwp-pairs') && !block.querySelector(':scope > [data-mwp-wrap]')) {
                block.removeAttribute('data-mwp-pairs');
            }
            if ((mixed || block.hasAttribute('data-mwp-pairs')) &&
                pairs.every(left => left.nextElementSibling?.classList.contains('label-right'))) {
                block.dataset.mwpPairs = '';
                block.removeAttribute('data-mwp-field');
                block.removeAttribute('data-mwp-concealed');
                block.style.removeProperty('--mwp-index');
                for (const left of pairs) {
                    const right = left.nextElementSibling!;
                    const pair = doc.createElement('span');
                    pair.dataset.mwpWrap = '';
                    left.before(pair);
                    while (pair.nextSibling && pair.nextSibling !== right) pair.append(pair.nextSibling);
                    pair.append(right);
                }
                fields.push(...block.querySelectorAll<HTMLElement>(':scope > [data-mwp-wrap]'));
            } else fields.push(block);
        }
        return fields;
    }
    // Keep game controls, progress nodes and text nodes alive. Remove each layout wrapper on teardown.
    const decorate = (card: HTMLElement, state: State, needs: Need[], visible: string[], fields: HTMLElement[]) => {
        card.dataset.mwpRow = '';
        card.dataset.mwpState = state;
        const add = (node: HTMLElement, key: string) => {
            node.dataset.mwpField = key;
            node.style.setProperty('--mwp-index', String(visible.indexOf(key) + 1));
            node.toggleAttribute('data-mwp-concealed', !visible.includes(key));
        };
        function wrap(node: Node) {
            const wrapper = doc.createElement('span');
            wrapper.dataset.mwpWrap = '';
            node.parentNode!.insertBefore(wrapper, node);
            wrapper.append(node);
            return wrapper;
        }
        let commands = card.querySelector<HTMLElement>('.mwp-commands');
        if (!commands) {
            commands = el('mwp-commands label');
            card.append(commands);
            const single = suggest('single', () => requirements(card));
            if (single) commands.append(single);
        }
        const single = commands.querySelector<HTMLElement>('.mwp-suggest');
        if (single) single.hidden = !needs.length;
        if (item.patientTransport !== 'status' && !item.peopleHidden?.includes('transport')) {
            const request = commands.querySelector<HTMLButtonElement>('button[data-mwp-request]');
            const collapsed = custom && !expanded && !!item.peopleCollapsed?.includes('transport');
            const found = requestLink(doc, card);
            if (!found) request?.remove();
            else if (request) request.hidden = collapsed;
            else {
                const action = button(label(item.patientTransport === 'locate' ? 'locate' : 'open'), () => {});
                action.dataset.mwpRequest = '';
                action.hidden = collapsed;
                action.onclick = event => {
                    if (!event.isTrusted) return;
                    const target = requestLink(doc, card);
                    if (!target) return;
                    if (item.patientTransport === 'locate') reveal(target);
                    else target.click();
                };
                commands.append(action);
            }
        }
        if (!custom) return;
        const name = card.querySelector<HTMLElement>('[data-mwp-field=name]') ??
            card.querySelector<HTMLElement>(':scope > .patient_name') ??
            [...card.childNodes].find(child => child.nodeType === Node.TEXT_NODE && textOf(child));
        if (name) add(name instanceof HTMLElement ? name : wrap(name), 'name');
        let badge = card.querySelector<HTMLElement>('[data-mwp-field=status]');
        if (!badge) {
            badge = doc.createElement('span');
            badge.className = 'label';
            card.append(badge);
        }
        add(badge, 'status');
        if (badge.textContent !== label(state)) badge.textContent = label(state);
        const progress = card.querySelector<HTMLElement>('.patient_progress');
        if (progress) {
            const parent = progress.parentElement!;
            const wrapper = parent.hasAttribute('data-mwp-wrap') ? parent : wrap(progress);
            add(wrapper, 'progress');
            updatePercent(wrapper, progress.querySelector<HTMLElement>('.progress-bar'));
        }
        for (const node of card.querySelectorAll<HTMLElement>(':scope > .alert')) add(node, 'needs');
        for (const node of fields) add(node, detailType(node));
    };
    function groupRow(key: string) {
        const row = el('mwp-group mwp-line');
        const toggle = button('', () => {
            if (open.has(key)) open.delete(key);
            else open.add(key);
            update();
        });
        const group = { row, toggle, cards: [] as HTMLElement[] };
        row.append(toggle);
        const action = suggest('group', () => group.cards.flatMap(requirements));
        if (action) row.append(action);
        groups.set(key, group);
        list.append(row);
        return group;
    }

    let frame = 0;
    const observer = new MutationObserver(changes => {
        if (frame) return;
        // A ticking treatment bar changes only its own percentage. Leave the other cards alone.
        if (changes.every(change => change.attributeName === 'style' &&
            change.target instanceof HTMLElement && change.target.matches('.patient_progress .progress-bar'))) {
            if (!custom) return;
            observer.disconnect();
            for (const bar of new Set(changes.map(change => change.target as HTMLElement))) {
                const wrapper = bar.closest<HTMLElement>('[data-mwp-field=progress]');
                if (wrapper) updatePercent(wrapper, bar);
            }
            observe();
            return;
        }
        frame = requestAnimationFrame(update);
    });
    function observe() {
        observer.observe(list, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'href'] });
    }
    function update() {
        cancelAnimationFrame(frame);
        frame = 0;
        observer.disconnect();
        const patients = cards();
        const count = patients.length;
        const text = search.value.trim().toLocaleLowerCase();
        const mode = item.patientGroup ?? 'auto';
        const useGroups = !text && (grouping ?? (mode === 'group' || (mode === 'auto' && count >= (item.groupThreshold ?? 31))));
        ui.hidden = !count;
        const empty = body.querySelector<HTMLElement>('.mw-empty');
        if (empty && !item.hidden?.includes('list')) empty.hidden = !!count || Number.parseInt(textOf(body.querySelector('#patient_button_text strong')), 10) > 0;
        list.toggleAttribute('data-mwp-grouped', useGroups);
        individual.setAttribute('aria-pressed', String(!useGroups));
        combined.setAttribute('aria-pressed', String(useGroups));
        combined.disabled = !!text;
        const summary = item.patientSummary ?? 'auto';
        counts.hidden = summary === 'never' || (summary === 'auto' && count < (item.summaryThreshold ?? 31));
        if (counts.hidden) filter = undefined;
        const numbers = { needs: 0, stopped: 0, running: 0 };
        const fields = patients.map(card => custom ? patientDetails(card) : []);
        const optional = new Set(fields.flat().map(detailType));
        const visible = order.filter(key => (expanded || !item.peopleCollapsed?.includes(key)) &&
            (key !== 'details' && key !== 'transport' || optional.has(key)));
        heading.hidden = item.view !== 'table' || useGroups;
        if (item.view === 'compact' && heading.dataset.fields !== visible.join()) {
            heading.dataset.fields = visible.join();
            body.style.setProperty('--mwp-count', String(Math.max(1, visible.length)));
        }
        if (item.view === 'table' && heading.dataset.fields !== visible.join()) {
            heading.dataset.fields = visible.join();
            body.style.setProperty('--mwp-tracks', 'repeat(' + visible.length + ', minmax(84px, 1fr))');
            heading.replaceChildren(...visible.map(key => Object.assign(doc.createElement('span'), { textContent: label(key) })));
        }
        for (const group of groups.values()) group.cards = [];
        let hasNeeds = false;
        for (const [index, card] of patients.entries()) {
            const needs = requirements(card);
            hasNeeds ||= !!needs.length;
            const state = stateOf(card, needs);
            numbers[state]++;
            decorate(card, state, needs, visible, fields[index]);
            let hidden = !!filter && filter !== state;
            if (text) {
                const name = card.querySelector('[data-mwp-field=name], .patient_name') ??
                    [...card.childNodes].find(child => child.nodeType === Node.TEXT_NODE && textOf(child));
                hidden ||= ![name && textOf(name), label(state), ...needs.map(need => need.label)]
                    .join(' ').toLocaleLowerCase().includes(text);
            }
            if (useGroups && !hidden) {
                const key = [label(state), ...needs.map(need => need.label).sort()].join(' · ');
                const group = groups.get(key) ?? groupRow(key);
                group.cards.push(card);
                group.row.dataset.mwpState = state;
                hidden = !open.has(key);
            }
            card.toggleAttribute('data-mwp-out', hidden);
        }
        if (details) details.hidden = !order.some(key =>
            item.peopleCollapsed?.includes(key) && (list.querySelector('[data-mwp-field=' + key + ']') ||
                (key === 'transport' && list.querySelector('[data-mwp-request]'))));
        let index = 0;
        for (const [key, { row, toggle, cards: members }] of groups) {
            if (!members.length) {
                row.remove();
                groups.delete(key);
                continue;
            }
            if (row.parentElement !== list) list.append(row);
            row.style.order = String(++index);
            toggle.setAttribute('aria-expanded', String(open.has(key)));
            toggle.textContent = (open.has(key) ? '▾ ' : '▸ ') + members.length + ' × ' + key;
            const action = row.querySelector<HTMLElement>('.mwp-suggest');
            if (action) action.hidden = !requirements(members[0]).length;
            for (const member of members) member.style.setProperty('--mwp-sort', String(++index));
        }
        if (all) all.hidden = !hasNeeds;
        for (const { state, select, bar } of stats) {
            select.textContent = label(state) + ' ' + numbers[state];
            select.setAttribute('aria-pressed', String(filter === state));
            bar.style.width = (numbers[state] * 100 / Math.max(1, count)) + '%';
        }
        total.textContent = label('total') + ' ' + count;
        observe();
    }
    update();
    // Assigned vehicles can be mounted later than patients. React only to vehicle/status updates.
    const requests = new MutationObserver(changes => {
        if (changes.some(change => change.type === 'attributes' || [...change.addedNodes, ...change.removedNodes]
            .some(node => node instanceof Element && (node.matches('tr,a,.building_list_fms') || node.querySelector('tr,a,.building_list_fms'))))) {
            if (!frame) frame = requestAnimationFrame(update);
        }
    });
    const mounted = requestAnimationFrame(() => {
        if (item.patientTransport === 'status' || item.peopleHidden?.includes('transport')) return;
        for (const host of doc.querySelectorAll('.mw-units .mw-unit-source')) {
            requests.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'href'] });
        }
        if (list.querySelector('a[href^="/vehicles/"]')) update();
    });
    return () => {
        requests.disconnect();
        cancelAnimationFrame(mounted);
        observer.disconnect();
        cancelAnimationFrame(frame);
        ui.remove();
        list.removeAttribute('data-mwp-grouped');
        for (const { row } of groups.values()) row.remove();
        for (const card of cards()) {
            for (const node of card.querySelectorAll('.mwp-commands, .mwp-percent, [data-mwp-field=status]')) node.remove();
            for (const node of card.querySelectorAll<HTMLElement>('[data-mwp-field]')) {
                node.removeAttribute('data-mwp-field');
                node.removeAttribute('data-mwp-concealed');
                node.style.removeProperty('--mwp-index');
                if (node.hasAttribute('data-mwp-wrap')) node.replaceWith(...node.childNodes);
            }
            for (const block of card.querySelectorAll('[data-mwp-pairs]')) block.removeAttribute('data-mwp-pairs');
            for (const key of ['data-mwp-row', 'data-mwp-state', 'data-mwp-out']) card.removeAttribute(key);
            card.style.removeProperty('--mwp-sort');
        }
    };
}
