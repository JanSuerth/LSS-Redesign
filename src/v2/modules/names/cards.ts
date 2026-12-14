// Names on the mission cards (taken from v1): every card has a progress bar without name or value and a state
// picture without text, hundreds of each in a busy alliance. Cards come and go and their bars move all the time, so
// only the elements that changed are named again, once per frame.

import type { wordsFor } from '../../core/words.ts';

type MissionState = 'rot' | 'gelb' | 'gruen';

const barSelector = '.progress-bar[id^="mission_bar_"][role="progressbar"]';
const iconSelector = 'img.mission_vehicle_state';
const both = `${barSelector}, ${iconSelector}`;
const written = ['alt', 'aria-label', 'aria-valuenow'];

/** One description for the list and the mission window. The ownership helpers handle native alt attributes. */
export function stateDescription(t: ReturnType<typeof wordsFor>) {
    const states = { rot: t('unattended'), gelb: t('attended'), gruen: t('met') };
    const unknown = t('unknownState');
    return (image: Element) => {
        if (image.matches('[role="none"], [role="presentation"]') || image.getAttribute('aria-label')?.trim()
            || image.getAttribute('aria-labelledby')?.trim() || image.getAttribute('title')?.trim()) return undefined;
        const key = /_(rot|gelb|gruen)\.(?:png|svg|gif)(?:[?#].*)?$/u.exec(image.getAttribute('src') ?? '')?.[1] as MissionState | undefined;
        return key ? states[key] : unknown;
    };
}

/** The progress made, from a bar that draws the work still left as its width in per cent; unknown otherwise. */
export function progressOf(bar: HTMLElement) {
    const left = Number(/^(\d+(?:\.\d+)?)%$/u.exec(bar.style.width.trim())?.[1] ?? Number.NaN);
    return Number.isFinite(left) ? Math.floor(100 - Math.min(100, left) + 1e-9) : undefined;
}

/** Names the mission list's cards and returns a function that removes the names this module wrote. */
export function startCardNames(root: Element, t: ReturnType<typeof wordsFor>): () => void {
    const describeState = stateDescription(t);
    const owned = new Map<Element, Map<string, string>>();
    // Attributes someone else changed after the module wrote them.
    const foreign = new WeakMap<Element, Set<string>>();
    const pending = new Set(root.querySelectorAll(both));
    // Named elements taken out of the list, stripped if they do not come back.
    const gone = new Set<Element>();
    let frame = 0;
    const set = (element: Element, attribute: string, value: string | undefined) => {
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
    const strip = (element: Element) => {
        for (const [attribute, value] of owned.get(element) ?? []) {
            if (element.getAttribute(attribute) === value) element.removeAttribute(attribute);
        }
        owned.delete(element);
    };
    const describe = (element: Element) => {
        if (element.matches(barSelector)) {
            // A name the game gives through a title or a label element is the bar's name.
            const named = element.matches('[aria-labelledby], [title]:not([title=""])');
            set(element, 'aria-label', named ? undefined : t('progress'));
            // The game declares a 0 to 100 range; a value of its own wins.
            const native = element.hasAttribute('aria-valuenow') && !owned.get(element)?.has('aria-valuenow');
            const scale = (element.getAttribute('aria-valuemin') ?? '0') === '0' && (element.getAttribute('aria-valuemax') ?? '100') === '100';
            const done = !native && scale ? progressOf(element as HTMLElement) : undefined;
            set(element, 'aria-valuenow', done === undefined ? undefined : String(done));
        } else if (element.matches(iconSelector)) {
            set(element, 'alt', describeState(element));
        } else {
            for (const attribute of written) set(element, attribute, undefined);
        }
    };
    const handle = (records: MutationRecord[]) => {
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
            if (type !== 'attributes' || attributeName === null) continue;
            const element = target as Element;
            // The module writes only while it is not observing, so any change to one of its attributes is someone
            // else's, even one that ends on the same value: from now on the attribute is theirs.
            const mine = owned.get(element);
            if (mine?.has(attributeName)) {
                mine.delete(attributeName);
                if (!mine.size) owned.delete(element);
                const attributes = foreign.get(element);
                if (attributes) attributes.add(attributeName);
                else foreign.set(element, new Set([attributeName]));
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
