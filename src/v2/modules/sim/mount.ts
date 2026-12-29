// The SimModus list's own parts (ported from v1, #146): a tools row in the head, a footer with
// totals, the patient count of each mission and the flash of a new mission. The game's nodes keep their ids, classes
// and handlers; the few that move return to their places on teardown.
import { mountRadar } from './radar.ts';
import { wordsFor } from '../../core/words.ts';

/**
 * Moves search, sorting and speed into a row of their own below the mission types. Returns the teardown.
 */
function mountHead(doc: Document, missionsOuter: Element) {
    const head = missionsOuter.querySelector('#missions-panel-head');
    const main = head?.querySelector(':scope > #missions-panel-main');
    if (!head || !main) return () => {};
    const tools = doc.createElement('div');
    tools.className = 'lssr-list-tools';
    const originals: [Element, Comment][] = [];
    const move = (node: Element | null | undefined) => {
        if (!node) return;
        const marker = doc.createComment('lssr');
        node.before(marker);
        originals.push([node, marker]);
        tools.append(node);
    };
    const sort = missionsOuter.querySelector('#missions-sortable-select');
    move(missionsOuter.querySelector('#search_input_field_missions'));
    move(sort?.closest('.mission-sorting') ?? sort);
    move(main.querySelector(':scope > .dropdown'));
    main.after(tools);
    return () => {
        for (const [node, marker] of originals.reverse()) {
            if (marker.isConnected) marker.replaceWith(node);
            else marker.remove();
        }
        tools.remove();
    };
}

export function mountList(doc: Document, missionsOuter: Element): () => void {
    const listBody = missionsOuter.querySelector('#missions-panel-body');
    if (!listBody) return () => {};
    const labels = wordsFor(doc, 'sim').list('totals');
    const stopHead = mountHead(doc, missionsOuter);
    const foot = doc.createElement('div');
    foot.className = 'lssr-list-foot';
    const totals = labels.map(() => {
        const item = doc.createElement('span');
        const value = doc.createElement('b');
        const label = doc.createTextNode('');
        item.append(value, ' ', label);
        foot.append(item);
        return { value, label };
    });
    listBody.after(foot);
    const known = new WeakSet<Element>();
    const timers = new Set<number>();
    let frame = 0;
    let started = false;
    const patientsOf = (panel: Element) => {
        const holder = panel.querySelector('[id^="mission_patients_"]');
        if (!holder) return 0;
        const total = holder.querySelector('[id^="mission_patient_summary_"]')?.textContent?.match(/\d+/u)?.[0];
        if (total) return Number(total);
        const individual = holder.querySelectorAll(':scope > [id^="patient_"]').length;
        if (individual) return individual;
        // The US line can read "15 Patient - 7 Untreated patients" without a separate summary (#113).
        return Number(holder.textContent.match(/^\s*(\d+)\s+patients?\b/iu)?.[1] ?? 0);
    };
    let pending = false;
    const sync = () => {
        frame = 0;
        // A hidden stack has no offset parents. Count once it is shown, not as an empty list.
        pending = listBody.getClientRects().length === 0;
        if (pending) {
            // Entries received in the background are no longer new when the tab opens.
            for (const entry of listBody.querySelectorAll('.missionSideBarEntry')) known.add(entry);
            return;
        }
        radar.reset();
        let shown = 0;
        let shownPatients = 0;
        // Read visibility for the whole batch before changing any row's style.
        const entries = [...listBody.querySelectorAll<HTMLElement>('.missionSideBarEntry')];
        const visible = entries.map(entry => !entry.classList.contains('hidden') && entry.offsetParent !== null);
        const rows = entries.map((entry, index) => {
            const panel = entry.querySelector(':scope > .panel');
            const patients = panel ? patientsOf(panel) : 0;
            if (panel && visible[index]) {
                shown += 1;
                shownPatients += patients;
                radar.collect(panel, patients);
            }
            return { entry, panel, patients };
        });
        for (const { entry, panel, patients } of rows) {
            if (!known.has(entry)) {
                known.add(entry);
                // Missions the game adds after the first look flash briefly.
                if (started && panel) {
                    panel.classList.add('lssr-list-new');
                    const timer = setTimeout(() => {
                        panel.classList.remove('lssr-list-new');
                        timers.delete(timer);
                    }, 3700);
                    timers.add(timer);
                }
            }
            if (panel) {
                const value = patients ? String(patients) : null;
                if (panel.getAttribute('data-lssr-patients') !== value) {
                    if (value) panel.setAttribute('data-lssr-patients', value);
                    else panel.removeAttribute('data-lssr-patients');
                }
            }
        }
        radar.render();
        started = true;
        [shown, shownPatients].forEach((number, index) => {
            const { value, label } = totals[index];
            const text = labels[index][number === 1 ? 0 : 1];
            if (value.textContent !== String(number)) value.textContent = String(number);
            if (label.data !== text) label.data = text;
        });
        if (!foot.isConnected) listBody.after(foot);
    };
    const schedule = () => { frame ||= requestAnimationFrame(sync); };
    const radar = mountRadar(doc, foot, listBody, schedule);
    const resize = new ResizeObserver(() => { if (pending) schedule(); });
    resize.observe(listBody);
    const observer = new MutationObserver(records => {
        for (const record of records) {
            const target = record.target instanceof Element ? record.target : record.target.parentElement;
            if (record.type === 'characterData' && !target?.closest('[id^="mission_patients_"], [id^="mission_missing_"]')) continue;
            if (record.type === 'childList' && target?.closest('.mission_overview_countdown')) continue;
            schedule();
            break;
        }
    });
    observer.observe(listBody, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    sync();
    return () => {
        resize.disconnect();
        observer.disconnect();
        cancelAnimationFrame(frame);
        for (const timer of timers) clearTimeout(timer);
        radar.clear();
        foot.remove();
        stopHead();
        for (const panel of listBody.querySelectorAll('.missionSideBarEntry > .panel')) {
            panel.classList.remove('lssr-list-new');
            panel.removeAttribute('data-lssr-patients');
        }
    };
}
