// Adapt the game's existing blocks. Each move leaves an anchor at its original spot so a
// layout change can return live controls, including forms replaced by the game, in order.
import { supplySelector, textOf } from '../sim/model.ts';
import { metMessage, plannedNeeds, plannedTable } from './planned-needs.ts';
import { ordered, titleCase } from './editor-fields.ts';
import { assignedPanels } from './native-assigned.ts';
import { vehicleActions } from './native-vehicles.ts';
import { responseControl } from './response.ts';
import { nativeCss, forecast } from './native-view.ts';
import type { Item, Text } from './types.ts';

export function nativePanels(doc: Document, t: Text) {
    const byId = (id: string) => doc.getElementById(id);
    const scope = byId('iframe-inside-container') ?? doc.body;
    const one = (selector: string) => scope.querySelector<HTMLElement>(selector);
    const many = (selector: string) => [...scope.querySelectorAll<HTMLElement>(selector)];
    const form = byId('mission-form') ?? one('#vehicle_list_step')?.closest('form') ?? byId('vehicle_list_step');
    const bar = byId('container_navbar_alarm');
    let missing = byId('missing_text');
    const vehicles = form && vehicleActions(doc, t, form, bar);
    const info = byId('mission_general_info');
    const heading = byId('missionH1');
    const profile = info?.querySelector<HTMLElement>('a[href^="/profile/"]');
    // The attribution is a separate native notice, independent of the mission creator.
    const sharedBy = one('#col_left > div.alert.alert-info:has(> a[href^="/profile/"]:only-child)');
    const people = byId('amount_of_people');
    const help = byId('mission_help') ?? one('a[href^="/einsaetze/"]:not(.visible-xs)');
    const details = one('.lssr-type-details');
    const scheduled = doc.querySelector<HTMLElement>('[id^="mission_countdown_start_in"]');
    const lines = [...byId('col_left')?.childNodes ?? []];
    const supplies = many(supplySelector);
    const aao = byId('mission-aao-group');
    const distance = many('[id="group_max_distance"], [id="group_aircraft_max_distance"]');
    const assigned = assignedPanels(doc, t, move);
    const cleanup: (() => void)[] = [];
    const response = form && responseControl(doc, t, form, move);
    if (response) cleanup.push(response.restore);
    const moved = new Map<HTMLElement, HTMLElement>();
    const style = Object.assign(doc.createElement('style'), { textContent: nativeCss });
    doc.head.append(style);
    const div = () => doc.createElement('div');

    function watch(node: HTMLElement, update: () => void, attributes: string[] = []) {
        const observer = new MutationObserver(update);
        observer.observe(node, { childList: true, subtree: true, characterData: true,
            ...(attributes.length ? { attributes: true, attributeFilter: attributes } : {}) });
        cleanup.push(() => observer.disconnect());
        update();
    }

    function move(node: HTMLElement, host: HTMLElement) {
        if (moved.get(node) === host) {
            if (node.parentElement !== host) host.append(node);
            return;
        }
        if (moved.has(node)) {
            // Repeated information panels may read the same source, never duplicate its controls or IDs.
            const mirror = doc.createElement('span');
            watch(node, () => { mirror.textContent = node.hidden || node.style.display === 'none' ? '' : textOf(node); }, ['hidden', 'style']);
            host.append(mirror);
            return;
        }
        if (!node.parentNode || node.contains(host)) return;
        moved.set(node, host);
        const anchor = doc.createComment('mission panel');
        node.before(anchor);
        // Keep the native form association even when moving a section out of a form.
        const owner = node.parentElement?.closest('form');
        const bound: Element[] = [];
        if (owner?.id && !node.matches('form')) {
            for (const control of [node, ...node.querySelectorAll('input, button, select, textarea, output')]) {
                if (!control.matches('input, button, select, textarea, output') || control.hasAttribute('form')) continue;
                control.setAttribute('form', owner.id);
                bound.push(control);
            }
        }
        host.append(node);
        // Remember the identity of anonymous native blocks, too. Do not restore
        // unrelated generated controls if the game replaces or removes a block.
        const selector = node.id ? '#' + CSS.escape(node.id)
            : node.matches('a[href^="/profile/"]') ? 'a[href^="/profile/"]'
            : node.matches('a[href^="/einsaetze/"]') ? 'a[href^="/einsaetze/"]'
            : node.matches('.alert:has(#tooltip-affected_people)') ? '.alert:has(#tooltip-affected_people)' : '';
        cleanup.push(() => {
            const current = node.parentElement === host ? node : selector ? host.querySelector<HTMLElement>(':scope > ' + selector) : null;
            if (current) anchor.replaceWith(current);
            else anchor.remove();
            for (const control of bound) if (control.getAttribute('form') === owner?.id) control.removeAttribute('form');
        });
    }

    // A mission can gain or lose its first unmet requirement after the layout has
    // mounted. Watch only the known insertion points and the current native notice.
    const notices: { field: HTMLElement; update: (shown: boolean) => void }[] = [];
    let noticeShown = false;
    let fallback: HTMLElement | undefined;
    function setFallback(value?: HTMLElement) {
        fallback = value;
        if (!noticeShown) for (const entry of notices) entry.update(false);
    }
    const observeNotice = new MutationObserver(refreshNotice);
    const observeSlots = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes, ...record.removedNodes]
            .some(child => child instanceof HTMLElement && child.id === 'missing_text'))) refreshNotice();
    });
    function refreshNotice() {
        observeNotice.disconnect();
        const notice = byId('missing_text');
        const target = notices[0]?.field;
        if (notice && target && !target.contains(notice)) move(notice, target);
        missing = notice;
        if (notice) observeNotice.observe(notice, { childList: true, subtree: true, characterData: true,
            attributes: true, attributeFilter: ['style', 'hidden', 'class'] });
        const shown = !!(notice && !notice.hidden && notice.style.display !== 'none'
            && !notice.classList.contains('hidden') && textOf(notice));
        noticeShown = shown;
        for (const entry of notices) entry.update(shown);
        form?.dispatchEvent(new Event('mw-needs'));
        vehicles?.schedule();
    }
    for (const source of [scope, byId('col_left'), byId('col_left')?.parentElement, missing?.parentElement]) {
        if (source) observeSlots.observe(source, { childList: true });
    }
    let tracking = false;
    function trackCoverage() {
        if (tracking) return;
        tracking = true;
        if (scheduled) {
            cleanup.push(plannedNeeds(doc, scheduled, lines,
                rows => setFallback(rows.length ? plannedTable(doc, t, rows) : undefined)));
        } else if (info) {
            // Absence of a request alone is not evidence that the game considers the mission covered.
            let green = false;
            watch(info, () => {
                const confirmed = /_gruen\./u.test(info.querySelector('img')?.getAttribute('src') ?? '');
                if (confirmed === green) return;
                green = confirmed;
                setFallback(green ? metMessage(doc, t) : undefined);
            }, ['src']);
        }
    }
    const noticeFrame = requestAnimationFrame(refreshNotice);
    cleanup.push(() => {
        cancelAnimationFrame(noticeFrame);
        observeSlots.disconnect();
        observeNotice.disconnect();
    });

    // On scheduled calls, native facts and requirements can be bare text between
    // line breaks. Leave unrelated extension content and all countdown nodes alone.
    function facts(target: HTMLElement) {
        const until = aao ? lines.indexOf(aao) : -1;
        if (!scheduled || until < 0) return;
        for (const [index, node] of lines.slice(0, until).entries()) {
            if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim() || lines[index + 1]?.nodeName !== 'BR') continue;
            const paragraph = div();
            if (node.parentElement?.id !== 'col_left') {
                paragraph.textContent = node.textContent;
                target.append(paragraph);
                continue;
            }
            const anchor = doc.createComment('mission fact');
            node.before(anchor);
            const br = lines[index + 1];
            paragraph.append(node, br);
            target.append(paragraph);
            cleanup.push(() => anchor.replaceWith(node, br));
        }
    }

    // Only decorate known controls. In particular never break the native alarm bar into
    // separate action panels or insert an additional button to proxy a dispatch.
    function arrangeBar(item: Item, node: HTMLElement) {
        if (!item.order?.length) return;
        const selectors: Record<string, string> = {
            dispatch: '#alert_btn, #mission_alarm_btn', next: '.alert_next, #alert_next_btn',
            alliance: '.alert_next_alliance', firstResponder: '.lssr-first-responder',
            suggest: '[data-mw-action="suggest"]', clear: '[data-mw-action="clear"], [data-mw-action="undo"]',
        };
        // Reorder only siblings and keep every native control in its delegated parent.
        // Match DOM and keyboard order, leaving unrelated slots and counters in place.
        const groups = new Map<HTMLElement, HTMLElement[]>();
        for (const key of ordered(item)) {
            for (const control of node.querySelectorAll<HTMLElement>(selectors[key])) {
                const parent = control.parentElement!;
                if (!groups.has(parent)) groups.set(parent, []);
                groups.get(parent)!.push(control);
            }
        }
        for (const [parent, controls] of groups) {
            const original = [...parent.children].filter((el): el is HTMLElement => controls.includes(el as HTMLElement));
            const slots = original.map(control => {
                const slot = doc.createComment('dispatch slot');
                control.before(slot);
                return slot;
            });
            slots.forEach((slot, index) => slot.after(controls[index]));
            cleanup.push(() => slots.forEach((slot, index) => {
                const control = original[index];
                if (control.parentElement === parent) slot.replaceWith(control);
                else slot.remove();
            }));
        }
    }

    function peopleSlots(item: Item): [string, string][] {
        if (item.panel === 'patients') return [
            ['summary', '#patient_button_form'], ['summary', '#patient_missing_requirements'], ['list', '#patient_full_view'],
        ];
        if (item.panel === 'care') return [['summary', '.alert:has(#tooltip-affected_people)']];
        return [['summary', '#prisoner_button_form'], ['list', '#prisoner_full_view, #mission_prisoners']];
    }

    // List contents are handled by the individual panels. Rebind those handlers only
    // when the game removes, replaces or first inserts a complete native block.
    function observePeople(root: HTMLElement, item: Item, mount: () => () => void) {
        const slots = peopleSlots(item).map(([key, selector]) => ({
            key, selector, target: root.querySelector<HTMLElement>('[data-field=' + key + ']')!,
            source: root.querySelector<HTMLElement>(selector),
        }));
        const empty = root.querySelector<HTMLElement>('.mw-empty')!;
        function visibility() {
            for (const { target } of slots) {
                (target.closest('details') ?? target).hidden = !slots.some(slot => slot.target === target && slot.source);
            }
            empty.hidden = slots.some(slot => slot.source && !item.hidden?.includes(slot.key));
        }
        visibility();
        let dispose = mount();
        const observer = new MutationObserver(records => {
            if (!records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
                node instanceof HTMLElement && slots.some(slot => node === slot.source || node.matches(slot.selector))))) return;
            const next = slots.map(slot => slot.target.querySelector<HTMLElement>(slot.selector) ?? one(slot.selector));
            if (next.every((node, i) => node === slots[i].source)) return;
            dispose();
            slots.forEach((slot, i) => {
                slot.source = next[i];
                if (slot.source && !slot.target.contains(slot.source)) move(slot.source, slot.target);
            });
            visibility();
            dispose = mount();
        });
        for (const node of [scope, byId('col_left'), byId('col_right'), byId('col_left')?.parentElement]) {
            if (node) observer.observe(node, { childList: true });
        }
        for (const { target } of slots) observer.observe(target, { childList: true, subtree: item.panel === 'care' });
        return () => { observer.disconnect(); dispose(); };
    }

    function content(item: Item) {
        const root = div();
        root.className = 'mw-live';
        root.dataset.panel = item.panel;
        root.dataset.view = item.view ?? 'native';
        root.dataset.status = item.status ?? (item.view === 'compact' ? 'square' : 'native');
        const empty = div();
        empty.className = 'mw-empty';
        empty.textContent = t('empty', { name: t('panel.' + item.panel) });
        const parts = new Map<string, HTMLElement>();
        function field(key: string) {
            let part = parts.get(key);
            if (!part) {
                part = div();
                part.dataset.field = key;
                if (item.panel === 'info' && ['address', 'creator', 'created', 'sharing', 'origin', 'overlay'].includes(key)) {
                    part.dataset.mwLabel = t('editor.label' + titleCase(key));
                }
                parts.set(key, part);
            }
            return part;
        }
        function add(key: string, ...nodes: (HTMLElement | null | undefined)[]) {
            for (const node of nodes) if (node) move(node, field(key));
        }
        function metadata(key: string, source: HTMLElement | null, read: () => string, attrs: string[]) {
            if (!source || !read()) return;
            const target = field(key);
            watch(source, () => { target.textContent = read(); }, attrs);
        }

        switch (item.panel) {
            case 'situation':
                for (const key of ordered(item)) field(key);
                break;
            case 'info': {
                const building = info?.dataset.generatingBuildingId;
                if (building && /^[1-9]\d*$/u.test(building)) {
                    const path = '/buildings/' + building;
                    const station = form?.querySelector('a[href="' + path + '"]');
                    const row = form?.querySelector('[building_id="' + building + '"], [building_id^="' + building + '_"]')?.closest('tr');
                    const link = doc.createElement('a');
                    link.href = path;
                    link.className = 'lightbox-open';
                    link.textContent = row?.getAttribute('building') || textOf(station) || '#' + building;
                    field('origin').append(link);
                }
                const shared = !!sharedBy || !!byId('new_mission_reply');
                if (shared || byId('mission_alliance_share_btn')) {
                    const status = field('sharing');
                    if (sharedBy) move(sharedBy, status);
                    else status.textContent = t(shared ? 'simState.shared' : 'simState.private');
                    status.toggleAttribute('data-shared', shared);
                }
                if (info?.dataset.additiveOverlays?.trim()) {
                    const overlay = field('overlay');
                    watch(info, () => {
                        const code = info.dataset.additiveOverlays?.trim() ?? '';
                        overlay.title = code.toUpperCase();
                        overlay.textContent = code ? t('editor.overlayActive') : '';
                        overlay.hidden = !code;
                    }, ['data-additive-overlays']);
                }
                metadata('address', info, () => info?.dataset.address ?? '', ['data-address']);
                if (profile && !heading?.contains(profile)) add('creator', profile);
                else metadata('creator', profile ?? null, () => textOf(profile), []);
                metadata('created', heading, () => {
                    const value = heading?.getAttribute('data-original-title') || heading?.title || '';
                    // Keep the date and time together without repeating the game's label.
                    return value.replace(/^[^\d:：]+[:：]\s*/u, '');
                }, ['data-original-title', 'title']);
                add('personnel', people);
                if (byId('patient_full_view') && !item.hidden?.includes('patients')) field('patients');
                break;
            }
            case 'help':
                add('vehicles', help, details);
                if (scheduled) {
                    const values = div();
                    facts(values);
                    if (values.childElementCount) field('vehicles').append(values);
                }
                break;
            case 'requirements':
                add('stations', byId('mission_required_buildings'));
                add('expansions', byId('mission_required_expansions'));
                add('vehicles', byId('mission_required_vehicles'));
                break;
            case 'missing': {
                const part = field('requirements');
                const mirror = notices.length ? doc.createElement('span') : null;
                if (mirror) part.append(mirror);
                else {
                    add('requirements', missing);
                    observeSlots.observe(part, { childList: true });
                }
                add('supplies', ...supplies);
                const enhanced = item.view === 'table' || item.view === 'compact';
                if (enhanced && !item.hidden?.includes('requirements')) trackCoverage();
                if (enhanced) vehicles?.compare(part, item.view === 'compact');
                let supplement: HTMLElement | undefined;
                notices.push({ field: part, update(shown) {
                    if (mirror) mirror.textContent = shown ? textOf(missing) : '';
                    // Only fold a structured, read-only notice. Unmapped content stays in view.
                    const toggle = part.querySelector<HTMLButtonElement>('.mw-original-notice');
                    if (toggle) toggle.hidden = !shown || !!mirror || !missing?.children.length
                        || !!missing.querySelector('a,button,input,select,textarea,[tabindex],[role=button],[onclick]')
                        || [...missing.childNodes].some(node => node instanceof Element
                            ? !node.matches('[data-requirement-type="vehicles"],[data-requirement-type="personnel"]')
                            : !!node.textContent?.trim());
                    supplement?.remove();
                    supplement = enhanced && !shown ? fallback?.cloneNode(true) as HTMLElement | undefined : undefined;
                    if (supplement) part.append(supplement);
                    part.toggleAttribute('data-mw-notice', shown);
                    part.hidden = !shown && !supplement;
                    empty.hidden = [...parts.values()].some(p => !p.hidden && !item.hidden?.includes(p.dataset.field!));
                } });
                break;
            }
            case 'aao':
                if (aao) {
                    const tabs = aao.querySelector<HTMLElement>('#aao-tabs');
                    if (tabs && (item.hidden?.includes('filters') || item.collapsed?.includes('filters') || item.order?.[0] === 'list')) {
                        add('filters', tabs);
                    }
                    add('list', aao);
                }
                break;
            case 'vehicles':
                add('distance', ...distance);
                if (form) {
                    const tabs = form.querySelector<HTMLElement>('#vehicle_list_step #tabs');
                    if (tabs && (item.hidden?.includes('filters') || item.collapsed?.includes('filters') || item.order?.[0] === 'list')) {
                        add('filters', tabs);
                    }
                    // Moving the form as one unit keeps delegated handlers and checkbox ownership intact.
                    add('list', form);
                    cleanup.push(forecast(doc, form, t, item));
                }
                break;
            case 'assigned':
                assigned.mount(item, root);
                return root;
            case 'selection':
                if (vehicles) {
                    vehicles.selection(item, field('summary'), field('list'));
                    if (item.estimate !== false) vehicles.addEstimate(field('list'));
                }
                response?.mount(field('response'));
                break;
            case 'patients':
            case 'care':
            case 'prisoners':
                // Keep insertion points even when the game adds the first list later.
                for (const [key, selector] of peopleSlots(item)) {
                    const target = field(key);
                    const source = one(selector);
                    if (source) move(source, target);
                }
                break;
            case 'log': {
                add('reply', byId('new_mission_reply'));
                add('messages', byId('mission_replies'));
                if (parts.has('reply') || parts.has('messages')) {
                    // A quiet line until the first reply arrives; CSS hides it once the native list has entries.
                    const none = doc.createElement('p');
                    none.className = 'mw-log-empty';
                    none.textContent = t('log.empty');
                    field('messages').prepend(none);
                }
                break;
            }
            case 'actions':
                for (const action of many('#mission_finish_now_btn, #mission_alliance_share_btn, [id^="mission_reload_request_"]')) {
                    if (!action.closest('tr, #container_navbar_alarm, #mission-form')) add('list', action);
                }
                break;
            case 'dispatch':
                if (bar) {
                    vehicles?.dispatch(item);
                    arrangeBar(item, bar);
                    move(bar, root);
                    return root;
                }
                break;
        }

        const keys = ordered(item);
        for (const key of keys) {
            const part = parts.get(key);
            if (!part) continue;
            if (item.hidden?.includes(key)) {
                part.classList.add('mw-suppressed');
                root.append(part);
            } else if (item.collapsed?.includes(key)) {
                const disclosure = doc.createElement('details');
                const summary = doc.createElement('summary');
                summary.textContent = t('editor.label' + titleCase(key));
                disclosure.append(summary, part);
                root.append(disclosure);
            } else {
                root.append(part);
            }
        }
        if (item.panel !== 'missing') empty.hidden = keys.some(key => parts.has(key) && !item.hidden?.includes(key));
        root.append(empty);
        return root;
    }

    function restore() {
        assigned.restore();
        vehicles?.restore();
        for (const undo of cleanup.reverse()) undo();
        style.remove();
    }
    return { content, restore, observePeople };
}
