import type { Text } from './types.ts';
import { storeFor } from '../../core/storage.ts';
import { hotkeyKey, hotkeyOf } from '../first-responder/settings.ts';

// As in v1, only advertise the game's defaults on pages with its shortcut handler.
// The third column connects an LSSR control to its native shortcut, if supplied.
const bindings = [
    ['[data-mw-nav=previous], #mission_previous_mission_btn', 'A', '#mission_previous_mission_btn'],
    ['[data-mw-nav=next], #mission_next_mission_btn', 'D', '#mission_next_mission_btn'],
    ['#alert_btn, #mission_alarm_btn', 'X', '#alert_btn[aria-keyshortcuts], #mission_alarm_btn[aria-keyshortcuts]'],
    ['.alert_next:not(.alert_next_alliance), #alert_next_btn:not(.alert_next_alliance)', 'S', '.alert_next[aria-keyshortcuts]:not(.alert_next_alliance)'],
    ['.alert_next_alliance', 'E'],
    ['#mission_alliance_share_btn, [data-mw-action=share]', 'W', '#mission_alliance_share_btn'],
    ['.missing_vehicles_load, .mw-gap button, [data-mw-action=load]', 'N', '.missing_vehicles_load'],
] as const;
const attribute = 'aria-keyshortcuts';

export function keyHints(doc: Document, tree: HTMLElement, t: Text) {
    const stage = tree.closest('.mw-stage')!;
    const defaults = [...doc.scripts].some(script => /\bfunction\s+checkCombinations\s*\(/u.test(script.textContent ?? ''));
    const responder = '.lssr-first-responder > button:first-child';
    const labels = new MutationObserver(refresh);
    const original = new Map<HTMLElement, { title: string | null; hint: string; key: string }>();

    function restore(node: HTMLElement) {
        const saved = original.get(node);
        if (!saved) return;
        if (node.title === saved.hint) {
            if (saved.title === null) node.removeAttribute('title');
            else node.title = saved.title;
        }
        if (node.getAttribute(attribute) === saved.key) node.removeAttribute(attribute);
        original.delete(node);
    }

    function hint(node: HTMLElement, fallback: string) {
        if (node.matches(':disabled,.disabled,[aria-disabled=true]')) return;
        const key = node.getAttribute(attribute) ?? fallback;
        if (!key) return;
        const title = node.getAttribute('title');
        const value = node instanceof HTMLInputElement ? node.value : node.textContent ?? '';
        // A newly inserted icon link may not have received its accessible name yet.
        const label = title || node.getAttribute('aria-label') || value.trim()
            || (node.matches('.alert_next_alliance') ? t('option.alliance')
                : node.matches('.alert_next, #alert_next_btn') ? t('option.next') : '');
        const text = label.endsWith('(' + key + ')') ? label : (label + ' (' + key + ')').trim();
        original.set(node, { title, hint: text, key: node.hasAttribute(attribute) ? '' : key });
        if (title !== text) node.title = text;
        if (!node.hasAttribute(attribute)) node.setAttribute(attribute, key);
    }

    function refresh() {
        labels.disconnect();
        for (const node of original.keys()) restore(node);
        for (const [selector, standard, source] of bindings) {
            const key = (source && stage.querySelector(source)?.getAttribute(attribute)) ?? (defaults ? standard : '');
            for (const node of stage.querySelectorAll<HTMLElement>(selector)) hint(node, key);
        }
        // The configurable FR shortcut always dispatches without sharing.
        const alarm = tree.querySelector<HTMLElement>(responder);
        if (alarm) hint(alarm, hotkeyOf(storeFor(doc.location.hostname).get(hotkeyKey)).toUpperCase());
        for (const node of stage.querySelectorAll(relevant)) {
            labels.observe(node, { attributeFilter: ['title', 'aria-label', 'disabled', 'aria-disabled', 'class', attribute] });
        }
    }

    // Navigation, native loading links and suggestion gaps can be replaced while the
    // window is open. Ignore counter text and unrelated vehicle table updates.
    const relevant = [...bindings.map(([selector]) => selector), responder].join(',');
    const observer = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
            node instanceof Element && (original.has(node as HTMLElement) || node.matches(relevant) || node.querySelector(relevant))))) refresh();
    });
    for (const region of stage.querySelectorAll('.mw-navigation, #container_navbar_alarm, #mission-form, .mw-picked')) {
        observer.observe(region, { childList: true, subtree: true });
    }
    refresh();
    return () => {
        observer.disconnect();
        labels.disconnect();
        for (const node of original.keys()) restore(node);
    };
}
