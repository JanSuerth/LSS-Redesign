// Names on the mission cards (taken from v1): every card has a progress bar without name or value and a state
// picture without text, hundreds of each in a busy alliance. Cards come and go and their bars move all the time, so
// only the elements that changed are named again, once per frame.

const barSelector = '.progress-bar[id^="mission_bar_"][role="progressbar"]';
const iconSelector = 'img.mission_vehicle_state';
const both = `${barSelector}, ${iconSelector}`;
const written = ['alt', 'aria-label', 'aria-valuenow'];

/** The state a card's picture shows, from the game's file name. */
export function stateOf(source) {
    return /_(rot|gelb|gruen)\.(?:png|svg|gif)(?:\?.*)?$/u.exec(source ?? '')?.[1] ?? '';
}

/** The progress made, from a bar that draws the work still left as its width in per cent; unknown otherwise. */
export function progressOf(bar) {
    const left = Number(/^(\d+(?:\.\d+)?)%$/u.exec(bar.style.width.trim())?.[1] ?? Number.NaN);
    return Number.isFinite(left) ? Math.floor(100 - Math.min(100, left) + 1e-9) : undefined;
}

/**
 * @param {Document} doc
 * @param {Element} root The mission list.
 * @param {ReturnType<typeof import('../../core/words.js').wordsFor>} t
 * @returns {() => void} Removes the names the module wrote.
 */
export function startCardNames(doc, root, t) {
    const states = { rot: t('unattended'), gelb: t('attended'), gruen: t('met') };
    /** @type {Map<Element, Map<string, string>>} */
    const owned = new Map();
    const pending = new Set(root.querySelectorAll(both));
    let frame = 0;
    let removed = false;
    const set = (element, attribute, value) => {
        const mine = owned.get(element);
        if (value === undefined) {
            if (!mine?.has(attribute)) return;
            mine.delete(attribute);
            if (!mine.size) owned.delete(element);
            element.removeAttribute(attribute);
            return;
        }
        // A value someone else set stays theirs.
        if (!mine?.has(attribute) && element.hasAttribute(attribute)) return;
        if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
        if (mine) mine.set(attribute, value);
        else owned.set(element, new Map([[attribute, value]]));
    };
    const strip = element => {
        for (const [attribute, value] of owned.get(element) ?? []) {
            if (element.getAttribute(attribute) === value) element.removeAttribute(attribute);
        }
        owned.delete(element);
    };
    const describe = element => {
        if (element.matches(barSelector)) {
            set(element, 'aria-label', t('progress'));
            // The game declares a 0 to 100 range; a value of its own wins.
            const native = element.hasAttribute('aria-valuenow') && !owned.get(element)?.has('aria-valuenow');
            const scale = (element.getAttribute('aria-valuemin') ?? '0') === '0' && (element.getAttribute('aria-valuemax') ?? '100') === '100';
            const done = !native && scale ? progressOf(/** @type {HTMLElement} */ (element)) : undefined;
            set(element, 'aria-valuenow', done === undefined ? undefined : String(done));
        } else if (element.matches(iconSelector)) {
            const state = stateOf(element.getAttribute('src'));
            set(element, 'alt', state ? states[state] : undefined);
        } else {
            for (const attribute of written) set(element, attribute, undefined);
        }
    };
    const handle = records => {
        for (const { type, target, attributeName, addedNodes, removedNodes } of records) {
            if (type === 'childList') {
                if (removedNodes.length && owned.size) removed = true;
                for (const node of addedNodes) {
                    if (!(node instanceof Element)) continue;
                    if (node.matches(both)) pending.add(node);
                    for (const element of node.querySelectorAll(both)) pending.add(element);
                }
                continue;
            }
            const element = /** @type {Element} */ (target);
            // Someone else wrote one of the module's attributes: from now on it is theirs.
            if (written.includes(attributeName) && owned.get(element)?.get(attributeName) !== element.getAttribute(attributeName)) {
                const mine = owned.get(element);
                mine?.delete(attributeName);
                if (mine && !mine.size) owned.delete(element);
            }
            if (element.matches(both) || owned.has(element)) pending.add(element);
        }
    };
    const options = { subtree: true, childList: true, attributes: true,
        attributeFilter: ['id', 'class', 'style', 'src', 'role', 'aria-valuemin', 'aria-valuemax', ...written] };
    const flush = () => {
        frame = 0;
        handle(observer.takeRecords());
        observer.disconnect();
        for (const element of pending) if (element.isConnected) describe(element);
        pending.clear();
        if (removed) for (const element of [...owned.keys()]) if (!element.isConnected) strip(element);
        removed = false;
        observer.observe(root, options);
    };
    const observer = new MutationObserver(records => {
        handle(records);
        if (pending.size || removed) frame ||= requestAnimationFrame(flush);
    });
    flush();
    return () => {
        observer.disconnect();
        if (frame) cancelAnimationFrame(frame);
        for (const element of [...owned.keys()]) strip(element);
        pending.clear();
    };
}
