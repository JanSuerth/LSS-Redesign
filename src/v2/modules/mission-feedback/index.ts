import { decorate, dockFeedback, stripStyle } from './strip.ts';
import { restyledBody } from '../skins/tokens.ts';
import type { Module } from '../../core/modules.ts';
import { wordsFor } from '../../core/words.ts';

// SimModus mission feedback (#156). Keep each message, including its dismiss control, in the game's own slot.
const slotIds = ['flash_insert_point', 'infoBox'];
const notice = '.alert';
const success = '.alert.alert-success:not(.alert-warning, .alert-danger, .alert-info)';
const interactive = 'a, button, input, select, textarea, [tabindex], [contenteditable], [role="button"]';
const dismissed = 'data-lssr-success-expired';

function watchSlot(slot: HTMLElement, doc: Document, sim: boolean) {
    const notes = sim ? decorate(slot, interactive) : null;
    const remaining = new WeakMap<Element, number>();
    const timers = new Map<Element, { id: number; end: number }>();
    const clear = (node: Element) => {
        const timer = timers.get(node);
        if (!timer) return;
        clearTimeout(timer.id);
        timers.delete(node);
        if (sim) {
            remaining.set(node, Math.max(0, timer.end - performance.now()));
            node.setAttribute('data-mw-running', 'paused');
        }
    };
    const tracked = new Set<Element>();
    const visible = new Set<Element>();
    const collapsed = new Map<Element, HTMLButtonElement | null>();
    const reopened = new WeakSet<Element>();
    const show = wordsFor(doc, 'feedback')('show');
    const forget = (node: Element) => {
        clear(node);
        if (tracked.delete(node)) viewport.unobserve(node);
        visible.delete(node);
        collapsed.get(node)?.remove();
        collapsed.delete(node);
        reopened.delete(node);
        node.removeAttribute(dismissed);
        remaining.delete(node);
        node.removeAttribute('data-mw-running');
    };
    const reading = (node: Element) => !doc.hidden && visible.has(node) && !node.matches(':hover, :focus-within');
    const schedule = (node: Element) => {
        clear(node);
        if (!reading(node)) return;
        const duration = sim ? remaining.get(node) ?? 5000 : 3000;
        if (sim) node.setAttribute('data-mw-running', 'active');
        const id = setTimeout(() => {
            if (!slot.contains(node) || !reading(node)) return;
            forget(node);
            node.setAttribute(dismissed, '');
            if (sim) {
                // Keep the native node ready for new content without leaving a reopen control.
                collapsed.set(node, null);
                return;
            }
            const button = doc.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-default btn-sm';
            button.textContent = show;
            button.addEventListener('click', () => {
                forget(node);
                reopened.add(node);
                // Keep the reopened message available until the game changes it.
                node.querySelector<HTMLElement>('.close[data-dismiss="alert"], .mw-note-close')?.focus();
            });
            collapsed.set(node, button);
            node.before(button);
        }, duration);
        timers.set(node, { id, end: performance.now() + duration });
    };
    const viewport = new IntersectionObserver(entries => {
        for (const entry of entries) {
            const node = entry.target;
            if (!tracked.has(node)) continue;
            if (entry.isIntersecting && entry.intersectionRatio >= 0.99) visible.add(node);
            else visible.delete(node);
            schedule(node);
        }
    }, { threshold: 0.99 });
    const eligible = (node: Element) => {
        if (!slot.contains(node) || !node.matches(success) || !node.textContent?.trim()) return false;
        // A message that asks the player to act must remain available.
        return !node.matches(interactive) && [...node.querySelectorAll(interactive)]
            .every(control => control.matches('.close[data-dismiss="alert"], .mw-note-close'));
    };
    const update = (node: Element, newContent = false) => {
        notes?.update(node, newContent);
        const timed = eligible(node);
        if (sim) node.toggleAttribute('data-mw-confirmation', timed);
        if (!timed) {
            forget(node);
            return;
        }
        // Cosmetic mutations must not reopen an expired confirmation or re-arm one the player reopened.
        if (!newContent && (tracked.has(node) || collapsed.has(node) || reopened.has(node))) return;
        forget(node);
        tracked.add(node);
        viewport.observe(node);
    };
    // Only the changed messages are restarted, so unrelated alerts can finish independently.
    const observer = new MutationObserver(records => {
        const changed = new Set<Element>();
        const contentChanged = new Set<Element>();
        for (const record of records) {
            const target = record.target instanceof Element ? record.target : record.target.parentElement;
            const alert = target?.closest(notice);
            if (alert) {
                changed.add(alert);
                if (record.type === 'characterData' || [...record.addedNodes, ...record.removedNodes]
                    .some(node => node.textContent?.trim())) contentChanged.add(alert);
            }
            if (target && (target.hasAttribute(dismissed) || tracked.has(target) || notes?.has(target))) changed.add(target);
            for (const node of record.addedNodes) {
                if (!(node instanceof Element)) continue;
                if (node.matches(notice)) changed.add(node);
                for (const child of node.querySelectorAll(notice)) changed.add(child);
            }
        }
        notes?.prune();
        for (const node of tracked) if (!slot.contains(node)) forget(node);
        for (const node of collapsed.keys()) if (!slot.contains(node)) forget(node);
        for (const node of changed) update(node, contentChanged.has(node));
    });
    const pause = (event: Event) => {
        const node = event.target instanceof Element ? event.target.closest(notice) : null;
        if (node) clear(node);
    };
    const resume = (event: MouseEvent | FocusEvent) => {
        const node = event.target instanceof Element ? event.target.closest(notice) : null;
        if (node && !(event.relatedTarget instanceof Node && node.contains(event.relatedTarget))) queueMicrotask(() => schedule(node));
    };
    const visibility = () => {
        for (const node of tracked) schedule(node);
    };
    observer.observe(slot, { childList: true, characterData: true, subtree: true, attributes: true,
        attributeFilter: ['class', 'href', 'role', 'tabindex', 'contenteditable', 'data-dismiss'] });
    slot.addEventListener('pointerover', pause);
    slot.addEventListener('pointerout', resume);
    slot.addEventListener('focusin', pause);
    slot.addEventListener('focusout', resume);
    doc.addEventListener('visibilitychange', visibility);
    for (const node of slot.querySelectorAll(sim ? notice : success)) update(node);
    return () => {
        observer.disconnect();
        viewport.disconnect();
        notes?.stop();
        for (const node of tracked) forget(node);
        for (const node of collapsed.keys()) forget(node);
        slot.removeEventListener('pointerover', pause);
        slot.removeEventListener('pointerout', resume);
        slot.removeEventListener('focusin', pause);
        slot.removeEventListener('focusout', resume);
        doc.removeEventListener('visibilitychange', visibility);
    };
}

export const missionFeedback: Module = {
    id: 'missionFeedback',
    pages: ['mission'],
    start({ document: doc }) {
        const root = doc.getElementById('iframe-inside-container') ?? doc.body;
        const style = doc.createElement('style');
        const container = root === doc.body ? '' : ' #iframe-inside-container';
        const scope = `${restyledBody}${container} :is(#flash_insert_point, #infoBox)`;
        style.textContent = `
${scope}, ${scope} .alert { position: static !important; }
${scope} .alert { white-space: normal; overflow-wrap: anywhere; }
${scope} .alert-success[${dismissed}] { display: none !important; }
${stripStyle}`;
        doc.head.append(style);
        const active = new Map<HTMLElement, () => void>();
        let dock: ReturnType<typeof dockFeedback> | undefined;
        let stage: HTMLElement | null = null;
        const sync = () => {
            const next = root.querySelector<HTMLElement>(':scope > .mw-stage');
            const enabled = doc.body.matches(restyledBody);
            const sim = enabled && !!next?.hasAttribute('data-sim-mode');
            if (stage !== next || sim !== !!dock) {
                for (const stop of active.values()) stop();
                active.clear();
                observer.disconnect();
                dock?.restore();
                stage = next;
                dock = sim && stage ? dockFeedback(stage, slotIds) : undefined;
                observe();
            }
            const current = enabled
                ? slotIds.map(id => doc.getElementById(id)).filter((slot): slot is HTMLElement => slot !== null && root.contains(slot)) : [];
            for (const [slot, stop] of active) {
                if (current.includes(slot)) continue;
                stop();
                active.delete(slot);
            }
            for (const slot of current) {
                dock?.dock(slot);
                if (!active.has(slot)) active.set(slot, watchSlot(slot, doc, !!dock?.strip.contains(slot)));
            }
        };
        const observer = new MutationObserver(sync);
        function observe() {
            observer.observe(doc.body, { attributeFilter: ['data-lssr-skin'], childList: root === doc.body });
            // The game can insert or replace a message slot directly in the mission container after load.
            if (root !== doc.body) observer.observe(root, { childList: true });
            if (stage) observer.observe(stage, { attributeFilter: ['data-sim-mode'] });
            if (dock) observer.observe(dock.strip, { childList: true });
        }
        observe();
        sync();
    },
};
