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
    const suggested = new Set<HTMLInputElement>();
    const estimates: HTMLElement[] = [];
    const comparisons: { target: HTMLElement; compact: boolean }[] = [];
    const signal = new AbortController();
    const boxes = () => [...form.querySelectorAll<HTMLInputElement>(selector)];
    const checked = () => boxes().filter(box => box.checked);
    const available = (box: HTMLInputElement) => box.isConnected && form.contains(box) && box.matches(selector + ':enabled');
    const refresh: ((list: HTMLInputElement[]) => void)[] = [];
    const observer = new MutationObserver(schedule);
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
        if (notice?.hidden || notice?.classList.contains('hidden')) model.needs = [];
        return { ...planSimVehicles(model, doc.location.hostname), needs: model.needs, assigned: model.assigned };
    }

    function schedule() {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            const selected = checked();
            bar?.toggleAttribute('data-mw-ready', selected.some(available));
            for (const update of refresh) update(selected);
            if (!estimates.length && !comparisons.length) return;
            const missing = doc.getElementById('missing_text');
            const preview = missing && !missing.hidden && !missing.classList.contains('hidden') && textOf(missing) ? plan() : null;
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
                    for (const row of rows) {
                        const line = doc.createElement('div');
                        const count = Object.assign(doc.createElement('strong'), { textContent: row.countText });
                        count.dataset.label = t('people.missing');
                        line.append(row.label + ' ', count);
                        // Matching vehicles already on their way, as in v1; they come on top of what the game lists.
                        if (row.pending) {
                            line.dataset.pending = row.pending >= row.amount ? 'all' : 'some';
                            line.append(Object.assign(doc.createElement('small'), {
                                className: 'mw-pending', textContent: t('people.pending', { n: row.pending }),
                            }));
                        }
                        target.append(line);
                    }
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
        if (featureOn(store, 'vehicleSuggestion')) {
            const state = doc.createElement('span');
            state.setAttribute('role', 'status');
            button('suggest', () => {
                const { picks, open } = plan();
                if (item.simMode && !picks.length && suggested.size) {
                    for (const box of suggested) change(box, false);
                    suggested.clear();
                    state.textContent = '';
                    return;
                }
                if (picks.length && item.suggestMode === 'preview') {
                    const names = picks.map(({ vehicle }) => nameOf(vehicle.box)).join('\n');
                    if (!window.confirm(t('native.preview') + '\n' + names)) return;
                }
                let count = 0;
                for (const { vehicle: { box } } of picks) {
                    if (box.checked) continue;
                    change(box, true);
                    if (box.checked) {
                        count++;
                        if (item.simMode) suggested.add(box);
                    }
                }
                const unresolved = open.some(entry => entry.unknown || entry.afterPicks > 0) || count < picks.length;
                state.textContent = t('native.added', { count }) + (unresolved ? ' · ' + t('native.unresolved') : '');
            });
            buttons.push(state);
            bar.append(state);
        }
        if (featureOn(store, 'clearSelection')) {
            let removed: HTMLInputElement[] = [];
            const forget = () => {
                clearTimeout(undoTimer);
                removed = [];
                undo.hidden = true;
            };
            const clear = button('clear', () => {
                const list = checked().filter(available);
                if (!list.length || (item.clearMode === 'confirm' && !window.confirm(t('native.confirm')))) return;
                forget();
                for (const box of list) change(box, false);
                if ((item.clearMode ?? 'undo') !== 'undo') return;
                removed = list.filter(box => !box.checked);
                undo.hidden = !removed.length;
                undoTimer = window.setTimeout(forget, 5000);
            });
            const undo = button('undo', () => {
                for (const box of removed) change(box, true);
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
        const draw = (selected: HTMLInputElement[]) => {
            if (item.simMode) {
                const count = Object.assign(doc.createElement('b'), { textContent: String(selected.length) });
                summary.replaceChildren(t('option.reserved') + ' ', count);
            } else summary.textContent = selected.length ? t('native.selected', { count: selected.length }) : empty;
            const rows = doc.createDocumentFragment();
            const groups = new Map<string, HTMLDetailsElement>();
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
                const row = doc.createElement('span');
                if (list.classList.contains('mw-picked')) {
                    const source = box.closest('tr');
                    const station = textOf(source?.querySelector('.mission_building_label'));
                    const time = source?.querySelector<HTMLElement>('[class*="alarm_distance_"]');
                    row.append(Object.assign(doc.createElement('b'), { textContent: name, title: name }),
                        Object.assign(doc.createElement('span'), { textContent: station, title: station }),
                        Object.assign(doc.createElement('small'), { textContent: shortTime(time) }));
                } else row.append(name);
                if (item.view === 'table') {
                    const station = textOf(box.closest('tr')?.querySelector('.mission_building_label'));
                    if (station) row.append(' · ', station);
                }
                if (suggested.has(box)) {
                    row.dataset.suggested = '';
                    row.title = t('native.suggest');
                }
                row.append(remove);
                if (!item.groupByType) rows.append(row);
                else {
                    const type = box.closest('tr')?.getAttribute('vehicle_type') || t('option.unknown');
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
                        groups.set(type, details);
                        rows.append(details);
                        group = details;
                    }
                    group.append(row);
                    group.firstElementChild!.textContent = type + ' (' + (group.childElementCount - 1) + ')';
                }
            }
            const estimate = estimates.find(node => node.parentElement === list);
            const focus = [...list.querySelectorAll('button')].indexOf(doc.activeElement as HTMLButtonElement);
            list.replaceChildren(rows);
            if (focus >= 0) {
                const buttons = list.querySelectorAll('button');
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
    observer.observe(form, { childList: true, subtree: true, attributes: true, attributeFilter: ['checked', 'disabled', 'data-mw-time'] });
    // Vehicles en route live outside the form; their rows count toward the requirements. Only rows coming and going
    // matter: the arrival cells change every second and must not wake the planner.
    const driving = doc.getElementById('mission_vehicle_driving');
    if (driving) {
        // The parent sees the table replaced; the table and its bodies see rows come and go.
        if (driving.parentElement) observer.observe(driving.parentElement, { childList: true });
        observer.observe(driving, { childList: true });
        for (const body of (driving as HTMLTableElement).tBodies ?? []) observer.observe(body, { childList: true });
    }
    for (const count of bar?.querySelectorAll('#vehicle_amount, .vehicle_amount_selected') ?? []) {
        observer.observe(count, { childList: true, subtree: true, characterData: true });
    }
    function restore() {
        observer.disconnect();
        bar?.removeAttribute('data-mw-ready');
        signal.abort();
        clearTimeout(undoTimer);
        cancelAnimationFrame(frame);
        for (const button of buttons) button.remove();
    }
    return { dispatch, selection, addEstimate, compare, restore, schedule };
}
