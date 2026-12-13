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
 * @param {Element} root The mission list.
 * @param {ReturnType<typeof import('../../core/words.js').wordsFor>} t
 * @returns {() => void} Removes the names the module wrote.
 */
export function startCardNames(root, t) {
    const states = { rot: t('unattended'), gelb: t('attended'), gruen: t('met') };
    /** @type {Map<Element, Map<string, string>>} */
    const owned = new Map();
    /** @type {WeakMap<Element, Set<string>>} Attributes someone else changed after the module wrote them. */
    const foreign = new WeakMap();
    const pending = new Set(root.querySelectorAll(both));
    /** @type {Set<Element>} Named elements taken out of the list; stripped if they do not come back. */
    const gone = new Set();
    let frame = 0;
    const set = (element, attribute, value) => {
        const mine = owned.get(element);
        if (value === undefined) {
            if (!mine?.has(attribute)) return;
            mine.delete(attribute);
            if (!mine.size) owned.delete(element);
            element.removeAttribute(attribute);
            return;
        }
        // A value someone else set, or an attribute someone else changed, stays theirs.
        if (foreign.get(element)?.has(attribute) || (!mine?.has(attribute) && element.hasAttribute(attribute))) return;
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
            // A name the game gives through a title or a label element is the bar's name.
            const named = element.matches('[aria-labelledby], [title]:not([title=""])');
            set(element, 'aria-label', named ? undefined : t('progress'));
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
                // Only elements can carry names; a counter's text node changing costs nothing.
                for (const node of removedNodes) {
                    if (!(node instanceof Element) || !owned.size) continue;
                    if (owned.has(node)) gone.add(node);
                    for (const element of node.querySelectorAll(both)) if (owned.has(element)) gone.add(element);
                }
                for (const node of addedNodes) {
                    if (!(node instanceof Element)) continue;
                    if (node.matches(both)) pending.add(node);
                    for (const element of node.querySelectorAll(both)) pending.add(element);
                }
                continue;
            }
            const element = /** @type {Element} */ (target);
            // The module writes only while it is not observing, so any change to one of its attributes is someone
            // else's, even one that ends on the same value: from now on the attribute is theirs.
            const mine = owned.get(element);
            if (mine?.has(attributeName)) {
                mine.delete(attributeName);
                if (!mine.size) owned.delete(element);
                if (!foreign.has(element)) foreign.set(element, new Set());
                foreign.get(element).add(attributeName);
            }
            if (element.matches(both) || owned.has(element)) pending.add(element);
        }
    };
    const options = { subtree: true, childList: true, attributes: true,
        attributeFilter: ['id', 'class', 'style', 'src', 'role', 'title', 'aria-labelledby', 'aria-valuemin', 'aria-valuemax', ...written] };
    const flush = () => {
        frame = 0;
        handle(observer.takeRecords());
        observer.disconnect();
        for (const element of pending) {
            if (root.contains(element)) describe(element);
            else strip(element);
        }
        pending.clear();
        for (const element of gone) if (!root.contains(element)) strip(element);
        gone.clear();
        observer.observe(root, options);
    };
    const observer = new MutationObserver(records => {
        handle(records);
        if (pending.size || gone.size) frame ||= requestAnimationFrame(flush);
    });
    flush();
    return () => {
        handle(observer.takeRecords());
        observer.disconnect();
        if (frame) cancelAnimationFrame(frame);
        for (const element of [...owned.keys()]) strip(element);
        pending.clear();
    };
}
