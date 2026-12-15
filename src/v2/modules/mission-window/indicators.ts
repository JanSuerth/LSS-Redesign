import type { Text } from './types.ts';

// Keep unread state on the current document only. Existing history is not new mail.
const initialized = new WeakSet<Element>();
const unread = new WeakSet<Element>();

export function indicators(doc: Document, tree: HTMLElement, t: Text) {
    const log = tree.querySelector('#mission_replies');
    const tabs = [...tree.querySelectorAll<HTMLButtonElement>('[role=tab][aria-controls]')].map(button => ({
        button, panel: doc.getElementById(button.getAttribute('aria-controls')!)!,
    })).filter(({ panel }) => panel);
    const refresh = () => {
        if (log && !log.closest('[hidden]') && !doc.hidden) {
            for (const child of log.children) unread.delete(child);
        }
        for (const { panel, button } of tabs) {
            const counts = [
                ['requests', panel.querySelectorAll('tr[data-mwa-group=requests]').length],
                ['patients', panel.querySelectorAll('.mission_patient').length],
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
                badge.title = t('option.' + key) + ' · ' + count;
                badge.setAttribute('aria-label', badge.title);
                // Include an actual word boundary between the visible tab name and its counter.
                badge.textContent = ' ' + count;
            }
            const badges = [...button.querySelectorAll<HTMLElement>('.mw-counter')];
            button.setAttribute('aria-label', button.title + badges.map(badge => badge.textContent).join(''));
            if (badges.length) button.setAttribute('aria-description', badges.map(badge => t('option.' + badge.dataset.counter)).join(', '));
            else button.removeAttribute('aria-description');
        }
    };
    const observer = new MutationObserver(records => {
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
    for (const { panel } of tabs) observer.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    for (const list of tree.querySelectorAll('#patient_full_view, .mw-unit-source')) {
        observer.observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-mwa-group'] });
    }
    doc.addEventListener('visibilitychange', refresh);
    refresh();
    return () => {
        observer.disconnect();
        doc.removeEventListener('visibilitychange', refresh);
    };
}
