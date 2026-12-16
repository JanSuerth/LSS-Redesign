import { railCounts } from './rail-counts.ts';
import type { Text } from './types.ts';

// Keep unread state on the current document only. Existing history is not new mail.
const initialized = new WeakSet<Element>();
const unread = new WeakSet<Element>();

// The shortcut follows the patient panel when the player moves it into a different tab.
function patientShortcuts(tree: HTMLElement, t: Text, editing: boolean) {
    const target = tree.querySelector<HTMLElement>('.mw-panel[data-panel=patients]');
    function jump() {
        if (!target || editing) return;
        for (let parent: HTMLElement | null = target; parent && parent !== tree; parent = parent.parentElement) {
            if (parent.matches('[role=tabpanel][hidden]')) {
                const id = parent.getAttribute('aria-labelledby');
                if (id) tree.ownerDocument.getElementById(id)?.click();
            }
        }
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'nearest' });
    }
    const rail = railCounts(tree, t, editing, jump);
    const buttons = [...tree.querySelectorAll<HTMLElement>('.mw-live[data-panel=info] [data-field=patients]')].map(host => {
        const button = tree.ownerDocument.createElement('button');
        button.type = 'button';
        button.className = 'mw-patient-link';
        button.title = t('native.patientJump');
        button.inert = editing;
        button.onclick = jump;
        host.append(button);
        return button;
    });
    let last = '';
    function update() {
        if (!buttons.length && !rail) return;
        const total = target?.querySelectorAll('.mission_patient').length ?? 0;
        const needs = target?.querySelectorAll('.mission_patient[data-mwp-state=needs]').length ?? 0;
        const running = target?.querySelectorAll('.mission_patient[data-mwp-state=running]').length ?? 0;
        const key = [total, running, needs].join();
        if (key === last) return;
        last = key;
        rail?.update(total, needs);
        for (const button of buttons) {
            button.hidden = !total;
            const disclosure = button.closest('details');
            if (disclosure) disclosure.hidden = !total;
            button.replaceChildren();
            for (const [label, count] of [['panel.patients', total], ['people.running', running], ['people.needs', needs]] as const) {
                const span = tree.ownerDocument.createElement('span');
                span.append(t(label) + ' ', Object.assign(tree.ownerDocument.createElement('b'), { textContent: String(count) }));
                button.append(span);
            }
            button.toggleAttribute('data-open-needs', needs > 0);
        }
    }
    return { update, dispose: () => rail?.dispose() };
}

export function indicators(doc: Document, tree: HTMLElement, t: Text, editing = false) {
    const sim = !!tree.querySelector('.mw-sim-frame');
    const patients = patientShortcuts(tree, t, editing);
    const log = tree.querySelector('#mission_replies');
    const tabs = [...tree.querySelectorAll<HTMLButtonElement>('.mw-tabbar > [role=tab][aria-controls]')].map(button => ({
        button, panel: doc.getElementById(button.getAttribute('aria-controls')!)!,
    })).filter(({ panel }) => panel);
    const refresh = () => {
        patients.update();
        if (log && !log.closest('[hidden]') && !doc.hidden) {
            for (const child of log.children) unread.delete(child);
        }
        for (const { panel, button } of tabs) {
            const total = panel.querySelectorAll('.mission_patient').length;
            const needs = sim && total ? panel.querySelectorAll('.mission_patient[data-mwp-state=needs]').length : 0;
            const counts = [
                ['available', panel.querySelectorAll('.mw-live[data-sim-mode] .vehicle_checkbox:enabled').length],
                ['assigned', sim ? panel.querySelectorAll('.mw-unit-source tbody tr[data-mwa-group]').length : 0],
                ['requests', panel.querySelectorAll('tbody tr[data-mwa-group=requests]').length],
                ['patients', needs || total],
                ['openActions', sim ? Number(panel.querySelector('.mw-action-list')?.getAttribute('data-mw-open')) || 0 : 0],
                ['unread', log && panel.contains(log) ? [...log.children].filter(entry => unread.has(entry)).length : 0],
            ] as const;
            for (const [key, count] of counts) {
                let badge = button.querySelector<HTMLElement>('[data-counter=' + key + ']');
                if (!count) {
                    badge?.remove();
                    continue;
                }
                if (!badge) {
                    badge = doc.createElement('span');
                    badge.className = 'mw-counter';
                    badge.dataset.counter = key;
                    button.append(badge);
                }
                const urgent = key === 'patients' && needs > 0;
                badge.toggleAttribute('data-open-needs', urgent || key === 'openActions');
                const label = key === 'assigned' ? t('panel.assigned') : t('option.' + key);
                badge.title = urgent ? t('native.openPatients') + ' · ' + needs + '/' + total : label + ' · ' + count;
                badge.setAttribute('aria-label', badge.title);
                // Include an actual word boundary between the visible tab name and its counter.
                if (badge.textContent !== ' ' + count) badge.textContent = ' ' + count;
            }
            const badges = [...button.querySelectorAll<HTMLElement>('.mw-counter')];
            button.setAttribute('aria-label', button.title + badges.map(badge => badge.textContent).join(''));
            if (badges.length) button.setAttribute('aria-description', badges.map(badge => {
                if (badge.dataset.counter === 'assigned') return t('panel.assigned');
                if (badge.dataset.counter === 'patients' && needs && needs < total) return badge.title;
                return t('option.' + badge.dataset.counter);
            }).join(', '));
            else button.removeAttribute('aria-description');
        }
    };
    if (editing) {
        refresh();
        return () => {};
    }
    const observer = new MutationObserver(records => {
        // Native countdowns replace text nodes every second. Only elements and
        // the observed attributes can change a count or mark a new message.
        if (!records.some(record => record.type === 'attributes'
            || [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1))) return;
        for (const record of records) {
            if (record.target !== log) continue;
            for (const node of record.addedNodes) {
                if (node instanceof Element && node.matches('li') && !initialized.has(node)) {
                    initialized.add(node);
                    unread.add(node);
                }
            }
        }
        refresh();
    });
    if (log) {
        for (const child of log.children) initialized.add(child);
        observer.observe(log, { childList: true });
    }
    if (sim) for (const actions of tree.querySelectorAll('.mw-action-list')) {
        observer.observe(actions, { attributeFilter: ['data-mw-open'] });
    }
    for (const { panel } of tabs) observer.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    for (const list of tree.querySelectorAll('.mw-live[data-panel=patients], .mw-unit-source, .mw-live[data-sim-mode] #mission-form')) {
        observer.observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-mwa-group', 'data-mwp-state', 'disabled'] });
    }
    doc.addEventListener('visibilitychange', refresh);
    refresh();
    return () => {
        patients.dispose();
        observer.disconnect();
        doc.removeEventListener('visibilitychange', refresh);
    };
}
