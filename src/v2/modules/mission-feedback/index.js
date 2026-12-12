import { wordsFor } from '../../core/words.js';

// SimModus mission feedback (#156). Keep each message, including its dismiss control, in the game's own slot.
const slotIds = ['flash_insert_point', 'infoBox'];
const notice = '.alert';
const success = '.alert.alert-success:not(.alert-warning, .alert-danger, .alert-info)';
const interactive = 'a, button, input, select, textarea, [tabindex], [contenteditable], [role="button"]';
const dismissed = 'data-lssr-success-expired';
const duration = 3000;

/** @param {HTMLElement} slot @param {Document} doc */
function watchSlot(slot, doc) {
    const timers = new Map();
    const clear = node => {
        if (!timers.has(node)) return;
        clearTimeout(timers.get(node));
        timers.delete(node);
    };
    const tracked = new Set();
    const visible = new Set();
    const collapsed = new Map();
    const reopened = new WeakSet();
    const show = wordsFor(doc, 'feedback')('show');
    const forget = node => {
        clear(node);
        if (tracked.delete(node)) viewport.unobserve(node);
        visible.delete(node);
        collapsed.get(node)?.remove();
        collapsed.delete(node);
        reopened.delete(node);
        node.removeAttribute(dismissed);
    };
    const reading = node => !doc.hidden && visible.has(node) && !node.matches(':hover, :focus-within');
    const schedule = node => {
        clear(node);
        if (!reading(node)) return;
        timers.set(node, setTimeout(() => {
            if (!slot.contains(node) || !reading(node)) return;
            forget(node);
            const button = doc.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-default btn-sm';
            button.textContent = show;
            button.addEventListener('click', () => {
                forget(node);
                reopened.add(node);
                // Keep the reopened message available until the game changes it.
                node.querySelector('.close[data-dismiss="alert"]')?.focus();
            });
            collapsed.set(node, button);
            node.setAttribute(dismissed, '');
            node.before(button);
        }, duration));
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
    const eligible = node => {
        if (!slot.contains(node) || !node.matches(success) || !node.textContent.trim()) return false;
        // A message that asks the player to act must remain available.
        return !node.matches(interactive) && [...node.querySelectorAll(interactive)]
            .every(control => control.matches('.close[data-dismiss="alert"]'));
    };
    const update = (node, newContent = false) => {
        if (!eligible(node)) {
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
        const changed = new Set();
        const contentChanged = new Set();
        for (const record of records) {
            const target = record.target instanceof Element ? record.target : record.target.parentElement;
            const alert = target?.closest(notice);
            if (alert) {
                changed.add(alert);
                if (record.type === 'characterData' || [...record.addedNodes, ...record.removedNodes]
                    .some(node => node.textContent?.trim())) contentChanged.add(alert);
            }
            if (target?.hasAttribute(dismissed) || tracked.has(target)) changed.add(target);
            for (const node of record.addedNodes) {
                if (!(node instanceof Element)) continue;
                if (node.matches(notice)) changed.add(node);
                for (const child of node.querySelectorAll(notice)) changed.add(child);
            }
        }
        for (const node of tracked) if (!slot.contains(node)) forget(node);
        for (const node of collapsed.keys()) if (!slot.contains(node)) forget(node);
        for (const node of changed) update(node, contentChanged.has(node));
    });
    const pause = event => {
        const node = event.target.closest?.(notice);
        if (node) clear(node);
    };
    const resume = event => {
        const node = event.target.closest?.(notice);
        if (node && !node.contains(event.relatedTarget)) queueMicrotask(() => schedule(node));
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
    for (const node of slot.querySelectorAll(success)) update(node);
    return () => {
        observer.disconnect();
        viewport.disconnect();
        for (const node of tracked) forget(node);
        for (const node of collapsed.keys()) forget(node);
        slot.removeEventListener('pointerover', pause);
        slot.removeEventListener('pointerout', resume);
        slot.removeEventListener('focusin', pause);
        slot.removeEventListener('focusout', resume);
        doc.removeEventListener('visibilitychange', visibility);
    };
}

/** @type {import('../../core/modules.js').Module} */
export const missionFeedback = {
    id: 'missionFeedback',
    pages: ['mission'],
    start({ document: doc }) {
        const root = doc.getElementById('iframe-inside-container') ?? doc.body;
        const style = doc.createElement('style');
        const container = root === doc.body ? '' : ' #iframe-inside-container';
        const scope = `body[data-lssr-skin="sim"]${container} :is(#flash_insert_point, #infoBox)`;
        style.textContent = `
${scope}, ${scope} .alert { position: static !important; }
${scope} .alert { white-space: normal; overflow-wrap: anywhere; }
${scope} .alert-success[${dismissed}] { display: none !important; }`;
        doc.head.append(style);
        const active = new Map();
        const sync = () => {
            const current = doc.body.dataset.lssrSkin === 'sim'
                ? slotIds.map(id => doc.getElementById(id)).filter(slot => slot && root.contains(slot)) : [];
            for (const [slot, stop] of active) {
                if (current.includes(slot)) continue;
                stop();
                active.delete(slot);
            }
            for (const slot of current) if (!active.has(slot)) active.set(slot, watchSlot(slot, doc));
        };
        const observer = new MutationObserver(sync);
        observer.observe(doc.body, { attributes: true, attributeFilter: ['data-lssr-skin'], childList: root === doc.body });
        // The game can insert or replace a message slot directly in the mission container after load.
        if (root !== doc.body) observer.observe(root, { childList: true });
        sync();
    },
};
