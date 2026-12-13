// Accessible names (taken from v1). On the overview the map filter button, the mission search and sorting, and the
// pictures of the top bar get names or are marked as decoration, and so do the mission cards' progress bars and state
// pictures (cards.js); in the mission window its progress, state and icons (mission.js). Nothing visible changes, and a
// name the game or another script set is never replaced (own.js).
import { wordsFor } from '../../core/words.js';
import { startCardNames } from './cards.js';
import { startMissionNames } from './mission.js';
import { keepNames } from './own.js';

/** @typedef {import('./own.js').Want} Want */

/** @type {import('../../core/modules.js').Module} */
export const names = {
    id: 'names',
    pages: ['overview', 'mission'],
    start({ page, document }) {
        if (page === 'mission') {
            startMissionNames(document);
            return;
        }
        startNames(document);
    },
};

/**
 * Keeps the overview's names in place. Only the parts the names depend on are watched, never the map or the mission
 * list, which change all the time.
 * @param {Document} doc
 * @returns {() => void} Removes the module's names.
 */
export function startNames(doc) {
    const t = wordsFor(doc, 'names');
    let cards;
    let listParent = doc.getElementById('map_outer')?.parentElement;
    let stopCards;
    const stopNames = keepNames(doc, want => {
        const list = doc.getElementById('missions_outer');
        if (list !== cards) {
            stopCards?.();
            stopCards = list && startCardNames(list, t);
            cards = list;
        }
        if (list?.parentElement) listParent = list.parentElement;
        controlNames(doc, t, want);
        const bar = doc.getElementById('col_navbar_holder');
        if (bar) barNames(doc, bar, t, want);
    }, observe => {
        observe(doc.getElementById('col_navbar_holder'));
        observe(doc.getElementById('missions-panel-head'));
        // A replaced list gets a fresh card observer; its contents are watched separately.
        observe(listParent, false);
        // A map filter button the game adds later.
        observe(doc.getElementById('map_outer'), false);
        for (const button of doc.querySelectorAll('.map-filters-btn')) observe(button);
    });
    return () => {
        stopNames();
        stopCards?.();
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
