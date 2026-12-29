import { lineIcon } from './icons.ts';
import type { Text } from './types.ts';

// The rail stays visible when the information column is closed. Count open
// requirement lines, not the sum of unlike vehicles, staff and supplies.
export function railCounts(tree: HTMLElement, t: Text, editing: boolean, jump: () => void) {
    const rail = tree.querySelector('.mw-sim-rail');
    const left = tree.querySelector('.mw-sim-left');
    if (!rail || !left) return;
    const missing = left.querySelector('.mw-live[data-panel=missing] [data-field=requirements]:not(.mw-suppressed)');
    const care = left.querySelector('.mwp-care');
    const button = (key: string) => rail.querySelector<HTMLButtonElement>('[data-rail=' + key + ']');
    const needs = button('missing');
    const support = button('care');
    const patients = tree.ownerDocument.createElement('button');
    patients.type = 'button';
    patients.dataset.rail = 'patients';
    patients.textContent = '✚';
    patients.title = t('panel.patients');
    patients.hidden = true;
    patients.onclick = jump;
    patients.disabled = editing;
    lineIcon(patients);
    if (support) support.before(patients);
    else rail.append(patients);

    function badge(control: HTMLButtonElement | null, count: number, label: string) {
        if (!control) return;
        const name = count ? label + ' · ' + count : label;
        if (control.title === name && control.hasAttribute('aria-label')) return;
        control.title = name;
        control.setAttribute('aria-label', name);
        control.querySelector('b')?.remove();
        if (count) {
            const value = tree.ownerDocument.createElement('b');
            value.textContent = String(count);
            value.setAttribute('aria-hidden', 'true');
            control.append(value);
        }
    }
    function refresh() {
        const planned = missing?.querySelector('.mw-planned-needs');
        const open = planned
            ? planned.querySelectorAll('[data-coverage]:not([data-coverage=met])').length
            : missing?.querySelectorAll('.mw-comparison > div, .mw-comparison tbody tr').length ?? 0;
        badge(needs, open, t('panel.missing'));
        badge(support, Number(care?.getAttribute('data-mw-open')) || 0, t('panel.care'));
    }
    const observer = new MutationObserver(refresh);
    if (!editing) {
        if (missing) observer.observe(missing, { childList: true, subtree: true });
        if (care) observer.observe(care, { attributeFilter: ['data-mw-open'] });
    }
    refresh();
    return {
        update(total: number, count: number) {
            const losingFocus = !total && patients === tree.ownerDocument.activeElement;
            patients.hidden = !total;
            if (losingFocus) (support ?? rail.querySelector<HTMLButtonElement>('button:enabled:not([hidden])'))?.focus();
            badge(patients, count, count ? t('native.openPatients') : t('panel.patients'));
        },
        dispose() {
            observer.disconnect();
            patients.remove();
            badge(needs, 0, t('panel.missing'));
            badge(support, 0, t('panel.care'));
        },
    };
}
