import { enabled, targets } from './actions-native.ts';
import { markSuggestion, selectionTable, suggestionGap } from './suggestion-view.ts';
import { missingRow } from './missing-row.ts';
// The native checkboxes are the single source of truth. No action in this file submits a form.
import { featureOn } from '../../core/modules.ts';
import { storeFor } from '../../core/storage.ts';
import { readSimModel, textOf } from '../sim/model.ts';
import { simVehicleTypes } from '../sim/needs.ts';
import { planSimVehicles } from '../sim/plan.ts';
import { clockOf, duration } from './native-view.ts';
import type { Item, Text } from './types.ts';

const selector = 'input[type="checkbox"]:is(.vehicle_checkbox, [name="vehicle_ids[]"])';

function nameOf(box: HTMLInputElement) {
    const row = box.closest('tr');
    return textOf(row?.querySelector('.mission_vehicle_label')) || row?.getAttribute('vehicle_caption')
        || box.getAttribute('aria-label') || textOf(row?.cells[1]);
}

export function vehicleActions(doc: Document, t: Text, form: HTMLElement, bar: HTMLElement | null) {
    const store = storeFor(doc.location.hostname);
    const buttons: HTMLElement[] = [];
    const suggested = new Map<HTMLInputElement, string>();
    let showGaps = false;
    const estimates: HTMLElement[] = [];
    const comparisons: { target: HTMLElement; compact: boolean }[] = [];
    const signal = new AbortController();
    const boxes = () => [...form.querySelectorAll<HTMLInputElement>(selector)];
    const checked = () => boxes().filter(box => box.checked);
    const available = (box: HTMLInputElement) => box.isConnected && form.contains(box) && box.matches(selector + ':enabled');
    const refresh: ((list: HTMLInputElement[], preview: ReturnType<typeof plan> | null) => void)[] = [];
    const observer = new MutationObserver(records => {
        if (records.some(record => record.type !== 'characterData' ||
            record.target.parentElement?.closest('#vehicle_amount,.vehicle_amount_selected') ||
            record.target.parentElement?.closest('tr')?.querySelector(selector + ':checked'))) schedule();
    });
    let frame = 0;
    let undoTimer = 0;

    let vehicleTypes: ReturnType<typeof simVehicleTypes> | undefined;
    /** Counts the vehicles en route that can meet each vehicle requirement, once per refresh, as v1 did. */
    function enRouteCounts(preview: ReturnType<typeof plan> | null) {
        const counts = new Map<string, number>();
        const driving = preview?.assigned.filter(vehicle => vehicle.driving) ?? [];
        if (!driving.length) return counts;
        vehicleTypes ??= simVehicleTypes(doc.location.hostname);
        const { typesByLabel, normalize } = vehicleTypes;
        for (const need of preview?.needs ?? []) {
            if (need.kind !== 'vehicles') continue;
            const types = typesByLabel.get(normalize(need.label));
            // Without a known type, the game's own type caption of a vehicle may still name the requirement.
            const count = driving.filter(vehicle => types
                ? /^\d+$/u.test(vehicle.typeId) && types.includes(Number(vehicle.typeId))
                : vehicle.type !== '' && normalize(vehicle.type) === normalize(need.label)).length;
            if (count) counts.set(need.label, count);
        }
        return counts;
    }

    function plan() {
        const model = readSimModel(doc);
        // Missing type attributes are unknown, not vehicle type 0.
        model.vehicles = model.vehicles.filter(({ box }) => /^\d+$/u.test(box.getAttribute('vehicle_type_id') ?? ''));
        const notice = doc.getElementById('missing_text');
        if (notice?.hidden || notice?.style.display === 'none' || notice?.classList.contains('hidden')) model.needs = [];
        return { ...planSimVehicles(model, doc.location.hostname), needs: model.needs, assigned: model.assigned };
    }

    function schedule() {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            const selected = checked();
            bar?.toggleAttribute('data-mw-ready', selected.some(available));
            for (const box of suggested.keys()) if (!box.checked || !form.contains(box)) suggested.delete(box);
            const missing = doc.getElementById('missing_text');
            const visible = missing && !missing.hidden && missing.style.display !== 'none'
                && !missing.classList.contains('hidden') && textOf(missing);
            const preview = visible && (estimates.length || comparisons.length || showGaps) ? plan() : null;
            for (const update of refresh) update(selected, preview);
            if (!estimates.length && !comparisons.length) return;
            const enRoute = comparisons.some(entry => entry.compact) ? enRouteCounts(preview) : new Map<string, number>();
            const estimatesByLabel = [...preview?.open ?? []];
            const rows = (preview?.needs ?? []).map(need => {
                const index = estimatesByLabel.findIndex(entry => entry.label === need.label);
                const estimate = need.kind === 'vehicles' && index >= 0 ? estimatesByLabel.splice(index, 1)[0] : undefined;
                const left = !estimate || estimate.unknown ? null : estimate.afterSelection;
                return { ...need, left, pending: enRoute.get(need.label) ?? 0 };
            });
            const needs = rows.filter(row => row.left !== 0).map(row => (row.left ?? '?') + ' × ' + row.label);
            for (const estimate of estimates) {
                estimate.hidden = rows.length === 0;
                estimate.textContent = t('native.after', { needs: needs.join(' · ') || '0' });
                estimate.title = estimate.textContent;
            }
            for (const { target, compact } of comparisons) {
                target.replaceChildren();
                if (compact) {
                    for (const row of rows) target.append(missingRow(doc, t, row));
                } else if (rows.length) {
                    const table = doc.createElement('table');
                    const head = table.createTHead().insertRow();
                    for (const key of ['requirements', 'needed', 'selected', 'estimated']) {
                        head.append(Object.assign(doc.createElement('th'), { scope: 'col', textContent: t('option.' + key) }));
                    }
                    const body = table.createTBody();
                    for (const { label, countText, amount, left } of rows) {
                        const row = body.insertRow();
                        for (const value of [label, countText, left == null ? '?' : amount - left, left ?? '?']) {
                            row.insertCell().textContent = String(value);
                        }
                    }
                    target.append(table);
                }
            }
        });
    }

    function compare(host: HTMLElement, compact: boolean) {
        const target = Object.assign(doc.createElement('div'), { className: 'mw-comparison' });
        comparisons.push({ target, compact });
        if (compact) {
            // Keep the game notice available verbatim below the parsed list.
            const toggle = Object.assign(doc.createElement('button'), {
                type: 'button', className: 'mw-original-notice', textContent: t('people.details'),
            });
            toggle.setAttribute('aria-expanded', 'false');
            toggle.setAttribute('aria-controls', 'missing_text');
            toggle.onclick = () => toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
            host.prepend(target, toggle);
        } else host.prepend(target);
        schedule();
    }

    function addEstimate(host: HTMLElement) {
        const estimate = doc.createElement('small');
        estimate.hidden = true;
        host.append(estimate);
        estimates.push(estimate);
        schedule();
    }

    function shortTime(cell: HTMLElement | null | undefined) {
        // The game's current text wins over the formatted copy, which can lag one frame behind it.
        const travel = duration(textOf(cell));
        return travel === undefined ? cell?.dataset.mwTime ?? textOf(cell) : clockOf(travel);
    }

    function change(box: HTMLInputElement, value: boolean) {
        if (available(box) && box.checked !== value) box.click();
    }

    function dispatch(item: Item) {
        if (!bar) return;
        function button(key: string, press: () => void) {
            const node = Object.assign(doc.createElement('button'), {
                type: 'button', textContent: t('native.' + key), className: 'btn btn-default btn-sm',
            });
            node.dataset.mwAction = key;
            node.addEventListener('click', event => {
                if (!event.isTrusted || event.defaultPrevented) return;
                press();
                schedule();
            });
            buttons.push(node);
            bar!.append(node);
            return node;
        }
        const state = doc.createElement('span');
        if (featureOn(store, 'vehicleSuggestion')) {
            state.setAttribute('role', 'status');
            button('suggest', () => {
                const { picks, open } = plan();
                // A partial reload may still leave no suitable vehicles. Keep earlier picks in that case.
                if (item.simMode && !picks.length && suggested.size && !open.some(need => !need.unknown && need.afterSelection > 0)) {
                    for (const box of suggested.keys()) change(box, false);
                    suggested.clear();
                    showGaps = false;
                    state.textContent = '';
                    return;
                }
                if (picks.length && item.suggestMode === 'preview') {
                    const names = picks.map(({ vehicle }) => nameOf(vehicle.box)).join('\n');
                    if (!window.confirm(t('native.preview') + '\n' + names)) return;
                }
                showGaps = !!item.simMode;
                let count = 0;
                for (const { vehicle: { box }, label } of picks) {
                    if (box.checked) continue;
                    change(box, true);
                    if (box.checked) {
                        count++;
                        if (item.simMode) suggested.set(box, label);
                    }
                }
                const unresolved = open.some(entry => entry.unknown || entry.afterPicks > 0) || count < picks.length;
                state.textContent = t('native.added', { count }) + (unresolved ? ' · ' + t('native.unresolved') : '');
            });
            buttons.push(state);
            bar.append(state);
        }
        if (featureOn(store, 'clearSelection')) {
            let removed: { box: HTMLInputElement; reason?: string }[] = [];
            let restoreGaps = false;
            const forget = () => {
                clearTimeout(undoTimer);
                undo.removeEventListener('blur', forget);
                removed = [];
                undo.hidden = true;
            };
            const clear = button('clear', () => {
                const list = checked().filter(available);
                if (!list.length || (item.clearMode === 'confirm' && !window.confirm(t('native.confirm')))) return;
                forget();
                state.textContent = '';
                restoreGaps = showGaps;
                showGaps = false;
                for (const box of list) {
                    const reason = suggested.get(box);
                    change(box, false);
                    if (!box.checked && (item.clearMode ?? 'undo') === 'undo') removed.push({ box, reason });
                }
                if (!removed.length) return;
                undo.hidden = false;
                if (doc.activeElement === clear) undo.focus({ preventScroll: true });
                undoTimer = window.setTimeout(() => {
                    // A keyboard user may still be reading the focused action.
                    if (doc.activeElement === undo) undo.addEventListener('blur', forget, { once: true });
                    else forget();
                }, 5000);
            });
            const undo = button('undo', () => {
                for (const { box, reason } of removed) {
                    if (box.checked || !available(box)) continue;
                    change(box, true);
                    if (!box.checked) continue;
                    if (reason) suggested.set(box, reason);
                    if (restoreGaps) showGaps = true;
                }
                if (doc.activeElement === undo && checked().some(available)) {
                    clear.disabled = false;
                    clear.focus({ preventScroll: true });
                }
                forget();
            });
            undo.hidden = true;
            clear.disabled = true;
            refresh.push(list => { clear.disabled = !list.some(available); });
        }
        schedule();
    }

    function selection(item: Item, summary: HTMLElement, list: HTMLElement) {
        list.className = 'mw-selection';
        const empty = t('empty', { name: t('panel.selection') });
        const folded = new Set<string>();
        const draw = (selected: HTMLInputElement[], preview: ReturnType<typeof plan> | null) => {
            if (item.simMode) {
                const count = Object.assign(doc.createElement('b'), { textContent: String(selected.length) });
                summary.replaceChildren(t('option.reserved') + ' ', count);
            } else summary.textContent = selected.length ? t('native.selected', { count: selected.length }) : empty;
            const rows = doc.createDocumentFragment();
            const groups = new Map<string, { details: HTMLDetailsElement; count: number }>();
            const tables = new Map<Node, ReturnType<typeof selectionTable>>();
            for (const box of selected) {
                const name = nameOf(box) || t('panel.vehicles');
                const remove = Object.assign(doc.createElement('button'), {
                    type: 'button', className: 'btn btn-default btn-xs', textContent: item.simMode ? '⊖' : '×', disabled: !available(box),
                    title: t('native.remove', { name }),
                });
                remove.setAttribute('aria-label', remove.title);
                remove.addEventListener('click', event => {
                    if (!event.isTrusted || event.defaultPrevented) return;
                    change(box, false);
                    schedule();
                });
                const source = box.closest('tr');
                let parent: HTMLElement | DocumentFragment = rows;
                if (item.groupByType) {
                    const type = source?.getAttribute('vehicle_type') || t('option.unknown');
                    let group = groups.get(type);
                    if (!group) {
                        const details = doc.createElement('details');
                        details.open = !folded.has(type);
                        details.addEventListener('toggle', () => {
                            if (!details.isConnected) return;
                            if (details.open) folded.delete(type);
                            else folded.add(type);
                        });
                        details.append(doc.createElement('summary'));
                        group = { details, count: 0 };
                        groups.set(type, group);
                        rows.append(details);
                    }
                    parent = group.details;
                    parent.firstElementChild!.textContent = type + ' (' + ++group.count + ')';
                }
                const reason = suggested.get(box);
                const station = textOf(source?.querySelector('.mission_building_label')) || source?.getAttribute('building') || '';
                const time = shortTime(source?.querySelector<HTMLElement>('[class*="alarm_distance_"]'));
                if (item.view === 'table') {
                    let table = tables.get(parent);
                    if (!table) {
                        table = selectionTable(doc, t);
                        tables.set(parent, table);
                        parent.append(table.table);
                    }
                    const row = table.add(name, station, time, remove);
                    if (reason) markSuggestion(row, reason, t);
                } else {
                    const row = doc.createElement('span');
                    if (list.classList.contains('mw-picked')) {
                        row.append(Object.assign(doc.createElement('b'), { textContent: name, title: name }),
                            Object.assign(doc.createElement('span'), { textContent: station, title: station }),
                            Object.assign(doc.createElement('small'), { textContent: time }));
                    } else row.append(name);
                    if (reason) markSuggestion(row, reason, t);
                    row.append(remove);
                    parent.append(row);
                }
            }
            if (showGaps && preview && item.simMode) {
                const gaps = preview.open.filter(entry => !entry.unknown && entry.afterSelection > 0);
                const load = gaps.some(gap => gap.afterPicks > 0) && targets(doc, 'load').find(choice => enabled(choice.node));
                const group = doc.createElement('div');
                group.className = 'mw-gaps';
                for (const gap of gaps) {
                    const ready = gap.afterSelection - gap.afterPicks;
                    const row = suggestionGap(doc, t, gap.label, gap.afterSelection, ready, !!load && !group.querySelector('button'));
                    const button = row.querySelector('button');
                    if (button && load) button.onclick = event => {
                        if (!event.isTrusted || event.defaultPrevented || !enabled(load.node)) return;
                        const current = targets(doc, 'load')[0];
                        if (current?.node === load.node && current.href === load.href && current.label === load.label) load.node.click();
                    };
                    group.append(row);
                }
                if (gaps.length) rows.append(group);
            }
            const estimate = estimates.find(node => node.parentElement === list);
            const loading = list.querySelector('.mw-gap button:focus');
            const focus = [...list.querySelectorAll('span > button, .mw-selection-table td > button')].indexOf(doc.activeElement as HTMLButtonElement);
            const gapScroll = list.querySelector('.mw-gaps')?.scrollTop;
            list.replaceChildren(rows);
            const gaps = list.querySelector('.mw-gaps');
            if (gaps && gapScroll) gaps.scrollTop = gapScroll;
            if (loading) {
                const next = [...list.querySelectorAll<HTMLButtonElement>('.mw-gap button')]
                    .find(node => node.getAttribute('aria-label') === loading.getAttribute('aria-label'));
                (next ?? bar?.querySelector<HTMLButtonElement>('[data-mw-action=suggest]'))?.focus({ preventScroll: true });
            } else if (focus >= 0) {
                const buttons = list.querySelectorAll<HTMLButtonElement>('span > button, .mw-selection-table td > button');
                const search = list.parentElement?.querySelector<HTMLInputElement>('.mw-free input');
                const fallback = search ?? [...boxes()].find(box => !box.disabled && box.getClientRects().length);
                (buttons[Math.min(focus, buttons.length - 1)] ?? fallback)?.focus({ preventScroll: true });
            }
            if (estimate) list.append(estimate);
            if (list.classList.contains('mw-picked')) form.dispatchEvent(new Event('mw-picks'));
        };
        refresh.push(draw);
        schedule();
        // Keep the native checkbox reference in memory only. External drops never carry a vehicle.
        let dragging: HTMLInputElement | undefined;
        function draggable() {
            for (const box of boxes()) {
                const row = box.closest('tr');
                if (row && !row.hasAttribute('draggable')) {
                    row.draggable = true;
                    row.dataset.mwDrag = '';
                }
            }
        }
        draggable();
        const additions = new MutationObserver(records => {
            if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1))) draggable();
        });
        additions.observe(form, { childList: true, subtree: true });
        signal.signal.addEventListener('abort', () => {
            additions.disconnect();
            for (const row of form.querySelectorAll('[data-mw-drag]')) {
                row.removeAttribute('draggable');
                row.removeAttribute('data-mw-drag');
            }
        });
        const options = { signal: signal.signal };
        form.addEventListener('dragstart', event => {
            if (!(event.target instanceof HTMLElement) || !event.target.matches('tr[data-mw-drag]')) return;
            const box = event.target.querySelector<HTMLInputElement>(selector);
            if (!box || box.checked || !available(box)) return;
            dragging = box;
            event.dataTransfer?.setData('application/x-lssr-selection', 'select');
        }, options);
        form.addEventListener('dragend', () => { dragging = undefined; }, options);
        for (const drop of [summary, list]) {
            // The wrappers can live in separate disclosure controls.
            drop.addEventListener('dragover', event => { if (dragging) event.preventDefault(); }, options);
            drop.addEventListener('drop', event => {
                if (!dragging || !event.isTrusted) return;
                event.preventDefault();
                change(dragging, true);
                dragging = undefined;
                schedule();
            }, options);
        }
    }

    form.addEventListener('change', event => {
        if (event.target instanceof HTMLInputElement && !event.target.checked) suggested.delete(event.target);
        schedule();
    }, { signal: signal.signal });
    observer.observe(form, { childList: true, subtree: true, characterData: true,
        attributeFilter: ['checked', 'disabled', 'data-mw-time', 'vehicle_type_id', 'vehicle_type', 'building'] });
    // A status update can precede the move between the native tables. Rebind
    // when the game replaces a table, but ignore all ticking ETA text.
    const units = new MutationObserver(records => {
        if (records.some(record => record.attributeName === 'vehicle_type_id' ||
            (record.target instanceof Element && record.target.matches(record.attributeName ? '.building_list_fms' : 'table,tbody,tr')))) schedule();
    });
    const slots = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes, ...record.removedNodes]
            .some(node => node instanceof Element && node.matches('#mission_vehicle_driving,#mission_vehicle_at_mission')))) {
            bindUnits();
            schedule();
        }
    });
    function bindUnits() {
        units.disconnect();
        slots.disconnect();
        for (const table of doc.querySelectorAll('#mission_vehicle_driving,#mission_vehicle_at_mission,.mw-unit-source .mw-transfer')) {
            if (table.parentElement) slots.observe(table.parentElement, { childList: true });
            units.observe(table, { childList: true, subtree: true, attributeFilter: ['vehicle_type_id', 'class'] });
        }
        for (const host of doc.querySelectorAll('#col_left,.mw-unit-source')) slots.observe(host, { childList: true });
    }
    queueMicrotask(() => {
        if (!signal.signal.aborted && comparisons.some(entry => entry.compact)) bindUnits();
    });
    for (const count of bar?.querySelectorAll('#vehicle_amount, .vehicle_amount_selected') ?? []) {
        observer.observe(count, { childList: true, subtree: true, characterData: true });
    }
    function restore() {
        observer.disconnect();
        units.disconnect();
        slots.disconnect();
        bar?.removeAttribute('data-mw-ready');
        signal.abort();
        clearTimeout(undoTimer);
        cancelAnimationFrame(frame);
        for (const button of buttons) button.remove();
    }
    return { dispatch, selection, addEstimate, compare, restore, schedule };
}
