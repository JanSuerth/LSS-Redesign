// Keeps names in place while the game rewrites a page. A name the game or another script set is never replaced: an
// attribute is written only when it is missing, and given up for good as soon as someone else changes it. Names that
// are no longer wanted are removed. Changes are gathered into one pass per frame.

/** @typedef {(node: Element, attribute: string, value: string) => void} Want */
/** @typedef {(node: Element | null | undefined, deep?: boolean) => void} Observe */

const attributeFilter = ['class', 'style', 'src', 'href', 'role', 'alt', 'title', 'aria-label', 'aria-labelledby',
    'aria-valuemin', 'aria-valuemax', 'aria-valuenow'];

/**
 * @param {Document} doc
 * @param {(want: Want) => void} collect Says which names are wanted now.
 * @param {(observe: Observe) => void} watch Says which nodes to watch: deep (subtree, text and attributes) or only
 *   for added and removed children. Called again after every pass, for nodes the game added.
 * @returns {() => void} Removes the names that were written and still stand.
 */
export function keepNames(doc, collect, watch) {
    /** @type {Map<Element, Map<string, string>>} What was written, by node and attribute. */
    const written = new Map();
    /** @type {WeakMap<Element, Set<string>>} Attributes someone else changed after they were written. */
    const foreign = new WeakMap();

    const giveUp = (node, attribute) => {
        if (!foreign.has(node)) foreign.set(node, new Set());
        foreign.get(node).add(attribute);
    };
    // Every change to a written attribute that the module did not make is someone else's, even one that ends on the
    // value the module wrote.
    const note = records => {
        for (const { type, target, attributeName } of records) {
            const attributes = type === 'attributes' ? written.get(/** @type {Element} */ (target)) : undefined;
            if (!attributes?.has(attributeName)) continue;
            attributes.delete(attributeName);
            giveUp(target, attributeName);
        }
    };

    const pass = () => {
        /** @type {Map<Element, Map<string, string>>} */
        const wanted = new Map();
        collect((node, attribute, value) => {
            if (!wanted.has(node)) wanted.set(node, new Map());
            wanted.get(node).set(attribute, value);
        });
        // Give up what others changed, and remove names no longer needed.
        for (const [node, attributes] of written) {
            for (const [attribute, value] of attributes) {
                const others = node.getAttribute(attribute) !== value;
                if (!others && wanted.get(node)?.get(attribute) === value) continue;
                if (others) giveUp(node, attribute);
                else node.removeAttribute(attribute);
                attributes.delete(attribute);
            }
            if (!attributes.size || !node.isConnected) written.delete(node);
        }
        for (const [node, attributes] of wanted) {
            for (const [attribute, value] of attributes) {
                if (node.hasAttribute(attribute) || foreign.get(node)?.has(attribute)) continue;
                node.setAttribute(attribute, value);
                if (!written.has(node)) written.set(node, new Map());
                written.get(node).set(attribute, value);
            }
        }
    };

    let queued = 0;
    const observer = new MutationObserver(records => {
        note(records);
        schedule();
    });
    /** @type {Observe} */
    const observe = (node, deep = true) => {
        if (!node) return;
        observer.observe(node, deep ? { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter }
            : { childList: true });
    };
    const run = () => {
        note(observer.takeRecords());
        observer.disconnect();
        pass();
        watch(observe);
    };
    const schedule = () => {
        queued ||= requestAnimationFrame(() => {
            queued = 0;
            run();
        });
    };
    run();
    // A label shown only at some widths decides whether a link needs a name.
    const view = doc.defaultView;
    view?.addEventListener('resize', schedule);
    return () => {
        note(observer.takeRecords());
        observer.disconnect();
        view?.removeEventListener('resize', schedule);
        if (queued) cancelAnimationFrame(queued);
        for (const [node, attributes] of written) {
            for (const [attribute, value] of attributes) if (node.getAttribute(attribute) === value) node.removeAttribute(attribute);
        }
        written.clear();
    };
}
