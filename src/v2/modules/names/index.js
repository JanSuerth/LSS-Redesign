// Accessible names on the overview (taken from v1): the map filter button, the mission search and sorting, and the
// pictures of the top bar get names, or are marked as decoration; the mission cards' progress bars and state pictures
// get names too (cards.js). Nothing visible changes. A name the game or another script set is never replaced: the
// module writes an attribute only when it is missing, and gives up an attribute as soon as someone else changes it.
import { wordsFor } from '../../core/words.js';
import { startCardNames } from './cards.js';

/** @typedef {(node: Element, attribute: string, value: string) => void} Want */

/** @type {import('../../core/modules.js').Module} */
export const names = {
    id: 'names',
    pages: ['overview'],
    start({ document }) {
        startNames(document);
        const list = document.getElementById('missions_outer');
        if (list) startCardNames(document, list, wordsFor(document, 'names'));
    },
};

/**
 * Keeps the names in place while the game rewrites the overview. Returns a function that removes the module's names.
 * @param {Document} doc
 */
export function startNames(doc) {
    const t = wordsFor(doc, 'names');
    /** @type {Map<Element, Map<string, string>>} What the module wrote, by node and attribute. */
    const written = new Map();
    /** @type {WeakMap<Element, Set<string>>} Attributes someone else has changed after the module wrote them. */
    const foreign = new WeakMap();

    const pass = () => {
        /** @type {Map<Element, Map<string, string>>} */
        const wanted = new Map();
        /** @type {Want} */
        const want = (node, attribute, value) => {
            if (!wanted.has(node)) wanted.set(node, new Map());
            wanted.get(node).set(attribute, value);
        };
        controlNames(doc, t, want);
        const bar = doc.getElementById('col_navbar_holder');
        if (bar) barNames(doc, bar, t, want);

        // Give up what others changed, and remove names no longer needed.
        for (const [node, attributes] of written) {
            for (const [attribute, value] of attributes) {
                const current = node.getAttribute(attribute);
                const others = current !== value;
                if (!others && wanted.get(node)?.get(attribute) === value) continue;
                if (others) foreign.has(node) ? foreign.get(node).add(attribute) : foreign.set(node, new Set([attribute]));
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
    const schedule = () => {
        queued ||= requestAnimationFrame(() => {
            queued = 0;
            pass();
            watch();
        });
    };
    // Only the parts the names depend on are watched, never the map or the mission list, which change all the time.
    // The module's own writes lead to one quiet extra pass.
    const observer = new MutationObserver(schedule);
    const deep = { childList: true, subtree: true, characterData: true, attributes: true,
        attributeFilter: ['class', 'style', 'href', 'alt', 'title', 'aria-label', 'aria-labelledby'] };
    const watchDeep = node => node && observer.observe(node, deep);
    const watch = () => {
        for (const button of doc.querySelectorAll('.map-filters-btn')) watchDeep(button);
    };
    watchDeep(doc.getElementById('col_navbar_holder'));
    watchDeep(doc.getElementById('missions-panel-head'));
    // A map filter button the game adds later.
    const map = doc.getElementById('map_outer');
    if (map) observer.observe(map, { childList: true });
    pass();
    watch();
    // A label shown only at some widths decides whether a link needs a name.
    const view = doc.defaultView;
    view?.addEventListener('resize', schedule);
    return () => {
        observer.disconnect();
        view?.removeEventListener('resize', schedule);
        if (queued) cancelAnimationFrame(queued);
        for (const [node, attributes] of written) {
            for (const [attribute, value] of attributes) if (node.getAttribute(attribute) === value) node.removeAttribute(attribute);
        }
        written.clear();
    };
}

/**
 * The map filter button, the mission search and the sort choice show no text of their own.
 * @param {Document} doc
 * @param {ReturnType<typeof wordsFor>} t
 * @param {Want} want
 */
function controlNames(doc, t, want) {
    /** @type {Array<[string, string]>} */
    const controls = [['.map-filters-btn', 'mapFilters'], ['#search_input_field_missions', 'search'], ['#missions-sortable-select', 'sort']];
    for (const [selector, key] of controls) {
        for (const control of /** @type {NodeListOf<HTMLElement & { labels?: NodeListOf<HTMLLabelElement> }>} */ (doc.querySelectorAll(selector))) {
            if (control.matches('[aria-labelledby], [title]:not([title=""])') || control.labels?.length) continue;
            if (key === 'mapFilters' && (control.innerText?.trim() || control.querySelector('img[alt]:not([alt=""]), svg title'))) continue;
            want(control, 'aria-label', t(key));
            // The map filter button's picture only repeats the name.
            for (const image of control.querySelectorAll('img')) want(image, 'alt', '');
        }
    }
}

/**
 * The game's top bar shows its pictures without text: the logo, the credit and coin icons whose links show only a
 * number, and icons beside a label. The daily reward button has its label only at narrow widths.
 * @param {Document} doc
 * @param {HTMLElement} bar
 * @param {ReturnType<typeof wordsFor>} t
 * @param {Want} want
 */
function barNames(doc, bar, t, want) {
    /** @type {Array<[RegExp, string]>} */
    const currencies = [[/\/credits$/u, t('credits')], [/\/coins$/u, t('coins')]];
    // A link whose label is shown only at some widths, and that has no named picture, is named with that label.
    const hiddenLabel = link => {
        if (!(link instanceof HTMLElement)) return '';
        const text = link.textContent.replace(/\s+/gu, ' ').trim();
        const named = link.matches('[aria-labelledby], [title]:not([title=""])') ||
            link.querySelector('img[alt]:not([alt=""]), svg title, [aria-label]:not([aria-label=""]), [aria-labelledby]');
        return text && !named && !link.innerText.trim() ? text : '';
    };
    // The logo names the game as the page title does.
    const brand = doc.title.split(/\s+[-–|]\s+/u)[0].trim() || doc.location.hostname.replace(/^www\./u, '');
    for (const image of bar.querySelectorAll('img')) {
        const link = image.closest('a:not(svg a)');
        const href = link?.getAttribute('href') ?? '';
        const currency = image.matches('.navbar-icon') && currencies.find(([pattern]) => pattern.test(href))?.[1];
        const label = link ? hiddenLabel(link) : '';
        if (currency) want(image, 'alt', currency);
        else if (link?.matches('.navbar-brand')) want(image, 'alt', brand);
        else if (/** @type {HTMLElement | null} */ (link ?? image.parentElement)?.innerText?.trim()) want(image, 'alt', '');
        else if (label) {
            want(image, 'alt', '');
            want(link, 'aria-label', label);
        }
    }
    for (const link of bar.querySelectorAll('a:not(svg a, :has(img))')) {
        const label = hiddenLabel(link);
        if (label) want(link, 'aria-label', label);
    }
}
