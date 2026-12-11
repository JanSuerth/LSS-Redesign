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
        clearTimeout(timers.get(node));
        timers.delete(node);
    };
    const restart = node => {
        clear(node);
        node.removeAttribute(dismissed);
        if (!slot.contains(node) || !node.matches(success) || !node.textContent.trim()) return;
        // A message that asks the player to act must remain available.
        if (node.matches(interactive) || [...node.querySelectorAll(interactive)].some(control => !control.matches('button.close[data-dismiss="alert"]'))) return;
        if (doc.hidden || node.matches(':hover, :focus-within')) return;
        timers.set(node, setTimeout(() => {
            timers.delete(node);
            if (slot.contains(node) && !doc.hidden && !node.matches(':hover, :focus-within')) node.setAttribute(dismissed, '');
        }, duration));
    };
    // Only the changed messages are restarted, so unrelated alerts can finish independently.
    const observer = new MutationObserver(records => {
        const changed = new Set();
        for (const record of records) {
            const target = record.target instanceof Element ? record.target : record.target.parentElement;
            const alert = target?.closest(notice);
            if (alert) changed.add(alert);
            if (target?.hasAttribute(dismissed) || timers.has(target)) changed.add(target);
            for (const node of record.addedNodes) {
                if (!(node instanceof Element)) continue;
                if (node.matches(notice)) changed.add(node);
                for (const child of node.querySelectorAll(notice)) changed.add(child);
            }
        }
        for (const node of timers.keys()) if (!slot.contains(node)) clear(node);
        for (const node of changed) restart(node);
    });
    const pause = event => {
        const node = event.target.closest?.(notice);
        if (node) clear(node);
    };
    const resume = event => {
        const node = event.target.closest?.(notice);
        if (node && !node.contains(event.relatedTarget)) queueMicrotask(() => restart(node));
    };
    const visibility = () => {
        for (const node of slot.querySelectorAll('.alert-success')) if (!node.hasAttribute(dismissed)) restart(node);
    };
    observer.observe(slot, { childList: true, characterData: true, subtree: true, attributes: true,
        attributeFilter: ['class', 'href', 'role', 'tabindex', 'contenteditable', 'data-dismiss'] });
    slot.addEventListener('pointerover', pause);
    slot.addEventListener('pointerout', resume);
    slot.addEventListener('focusin', pause);
    slot.addEventListener('focusout', resume);
    doc.addEventListener('visibilitychange', visibility);
    visibility();
    return () => {
        observer.disconnect();
        for (const node of timers.keys()) clear(node);
        for (const node of slot.querySelectorAll('[' + dismissed + ']')) node.removeAttribute(dismissed);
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
        const root = doc.getElementById('iframe-inside-container');
        if (!root) return;
        const style = doc.createElement('style');
        const scope = 'body[data-lssr-skin="sim"] #iframe-inside-container :is(#flash_insert_point, #infoBox)';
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
        observer.observe(doc.body, { attributes: true, attributeFilter: ['data-lssr-skin'] });
        // The game can insert or replace a message slot directly in the mission container after load.
        observer.observe(root, { childList: true });
        sync();
    },
};
