// The SimModus list's own parts (ported from v1, #146): a heading per state, a tools row in the head, a footer with
// totals, the patient count of each mission and the flash of a new mission. The game's nodes keep their ids, classes
// and handlers; the few that move return to their places on teardown.
import { wordsFor } from '../../core/words.js';
import { listStates } from './list.js';

/**
 * Moves search, sorting and speed into a row of their own below the mission types. Returns the teardown.
 * @param {Document} doc
 * @param {Element} missionsOuter
 */
function mountHead(doc, missionsOuter) {
    const head = missionsOuter.querySelector('#missions-panel-head');
    const main = head?.querySelector(':scope > #missions-panel-main');
    if (!head || !main) return () => {};
    const tools = doc.createElement('div');
    tools.className = 'lssr-list-tools';
    /** @type {Array<[Element, Comment]>} */
    const originals = [];
    const move = node => {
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

/**
 * @param {Document} doc
 * @param {Element} missionsOuter
 * @returns {() => void} The teardown.
 */
export function mountList(doc, missionsOuter) {
    const listBody = missionsOuter.querySelector('#missions-panel-body');
    if (!listBody) return () => {};
    const t = wordsFor(doc, 'sim');
    const words = { groups: t.list('groups'), totals: t.list('totals') };
    const stopHead = mountHead(doc, missionsOuter);
    const foot = doc.createElement('div');
    foot.className = 'lssr-list-foot';
    const totals = words.totals.map(() => {
        const item = doc.createElement('span');
        const value = doc.createElement('b');
        const label = doc.createTextNode('');
        item.append(value, ' ', label);
        foot.append(item);
        return { value, label };
    });
    listBody.after(foot);
    const groups = listStates.map((state, index) => {
        const group = doc.createElement('h3');
        group.className = 'lssr-list-group';
        group.dataset.state = state;
        const name = doc.createElement('span');
        const count = doc.createElement('b');
        group.append(name, ' ', count);
        listBody.append(group);
        return { state, index, group, name, count };
    });
    const known = new WeakSet();
    const timers = new Set();
    let frame = 0;
    let started = false;
    const patientsOf = panel => {
        const holder = panel.querySelector('[id^="mission_patients_"]');
        if (!holder) return 0;
        const total = holder.querySelector('[id^="mission_patient_summary_"]')?.textContent.match(/\d+/u)?.[0];
        return total ? Number(total) : holder.querySelectorAll(':scope > [id^="patient_"]').length;
    };
    const sync = () => {
        frame = 0;
        /** @type {Map<string, number>} */
        const counts = new Map(listStates.map(state => [state, 0]));
        let shown = 0;
        let shownPatients = 0;
        for (const entry of /** @type {NodeListOf<HTMLElement>} */ (listBody.querySelectorAll('.missionSideBarEntry'))) {
            const panel = entry.querySelector(':scope > .panel');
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
            const visible = !entry.classList.contains('hidden') && entry.offsetParent !== null;
            if (panel) {
                const patients = patientsOf(panel);
                if (visible) {
                    shown += 1;
                    shownPatients += patients;
                }
                const value = patients ? String(patients) : null;
                if (panel.getAttribute('data-lssr-patients') !== value) {
                    if (value) panel.setAttribute('data-lssr-patients', value);
                    else panel.removeAttribute('data-lssr-patients');
                }
            }
            const state = entry.getAttribute('data-mission-state-filter');
            if (state && counts.has(state) && visible) counts.set(state, counts.get(state) + 1);
        }
        started = true;
        for (const { state, index, group, name, count } of groups) {
            // The game's own state filter names the group in every edition.
            const label = missionsOuter.querySelector(`#mission_select_${state}`)?.getAttribute('title')?.trim() || words.groups[index];
            if (name.textContent !== label) name.textContent = label;
            const value = String(counts.get(state));
            if (count.textContent !== value) count.textContent = value;
            if (group.dataset.count !== value) group.dataset.count = value;
            if (!group.isConnected) listBody.append(group);
        }
        [shown, shownPatients].forEach((number, index) => {
            const { value, label } = totals[index];
            const text = words.totals[index][number === 1 ? 0 : 1];
            if (value.textContent !== String(number)) value.textContent = String(number);
            if (label.data !== text) label.data = text;
        });
        if (!foot.isConnected) listBody.after(foot);
    };
    const schedule = () => { frame ||= requestAnimationFrame(sync); };
    const observer = new MutationObserver(records => {
        if (records.every(record => groups.some(({ group }) => group.contains(record.target)))) return;
        schedule();
    });
    observer.observe(listBody, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    sync();
    return () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        for (const timer of timers) clearTimeout(timer);
        for (const { group } of groups) group.remove();
        foot.remove();
        stopHead();
        for (const panel of listBody.querySelectorAll('.missionSideBarEntry > .panel')) {
            panel.classList.remove('lssr-list-new');
            panel.removeAttribute('data-lssr-patients');
        }
    };
}
