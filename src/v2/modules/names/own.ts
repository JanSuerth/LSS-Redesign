// Keeps names in place while the game rewrites a page. A name the game or another script set is never replaced: an
// attribute is written only when it is missing, and given up for good as soon as someone else changes it. Names that
// are no longer wanted are removed. Changes are gathered into one pass per frame.

export type Want = (node: Element, attribute: string, value: string) => void;
type Overridden = (node: Element, attribute: string) => boolean;
type Observe = (node: Element | null | undefined, deep?: boolean) => void;

const attributeFilter = ['class', 'style', 'src', 'href', 'role', 'alt', 'title', 'aria-label', 'aria-labelledby',
    'aria-pressed', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow'];

/**
 * Collects wanted names and refreshes the watched nodes after every pass. A watch can include a
 * subtree, text and attributes, or just added and removed children. The return value removes
 * the names this module wrote that are still present.
 */
export function keepNames(doc: Document, collect: (want: Want, overridden: Overridden) => void, watch: (observe: Observe) => void): () => void {
    // What was written, by node and attribute.
    const written = new Map<Element, Map<string, string>>();
    // Attributes someone else changed after they were written.
    const foreign = new WeakMap<Element, Set<string>>();

    const giveUp = (node: Element, attribute: string) => {
        const attributes = foreign.get(node);
        if (attributes) attributes.add(attribute);
        else foreign.set(node, new Set([attribute]));
    };
    // Every change to a written attribute that the module did not make is someone else's, even one that ends on the
    // value the module wrote.
    const note = (records: MutationRecord[]) => {
        for (const { type, target, attributeName } of records) {
            if (type !== 'attributes' || attributeName === null) continue;
            const element = target as Element;
            const attributes = written.get(element);
            if (!attributes?.delete(attributeName)) continue;
            giveUp(element, attributeName);
        }
    };

    const pass = () => {
        const wanted = new Map<Element, Map<string, string>>();
        collect((node, attribute, value) => {
            const attributes = wanted.get(node);
            if (attributes) attributes.set(attribute, value);
            else wanted.set(node, new Map([[attribute, value]]));
        }, (node, attribute) => foreign.get(node)?.has(attribute) ?? false);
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
            let applied = written.get(node);
            for (const [attribute, value] of attributes) {
                if (node.hasAttribute(attribute) || foreign.get(node)?.has(attribute)) continue;
                node.setAttribute(attribute, value);
                if (!applied) {
                    applied = new Map();
                    written.set(node, applied);
                }
                applied.set(attribute, value);
            }
        }
    };

    let queued = 0;
    const observer = new MutationObserver(records => {
        note(records);
        schedule();
    });
    const observe: Observe = (node, deep = true) => {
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
