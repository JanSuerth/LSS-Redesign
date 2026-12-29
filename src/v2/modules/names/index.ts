// Accessible names (taken from v1). On the overview the map filter button, the mission search and sorting, and the
// pictures of the top bar get names or are marked as decoration, and so do the mission cards' progress bars and state
// pictures (cards.ts); in the mission window its progress, state and icons (mission.ts). Station filters also get toggle
// semantics and Space activation. Names set by the game or another script are preserved (own.ts).
import type { Module } from '../../core/modules.ts';
import { wordsFor } from '../../core/words.ts';
import { startCardNames } from './cards.ts';
import { startMissionNames } from './mission.ts';
import { keepNames, type Want } from './own.ts';

export const names: Module = {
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

const stationFilter = '#btn-group-building-select > .building_selection';

/** Keep native Enter and pointer activation. A link acting as a toggle also accepts Space. */
function stationKey(event: KeyboardEvent) {
    const link = event.target;
    if (event.key !== ' ' || event.defaultPrevented || !event.isTrusted || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
        || !(link instanceof HTMLAnchorElement) || !link.matches(stationFilter + '[role="button"][href]')
        || link.matches('.disabled,[aria-disabled=true]')) return;
    event.preventDefault();
    if (!event.repeat) link.click();
}

/**
 * Keeps the overview's names in place. Only the parts the names depend on are watched, never the map or the mission
 * list, which change all the time.
 * The return value removes the module's names.
 */
export function startNames(doc: Document): () => void {
    const t = wordsFor(doc, 'names');
    let stations: HTMLElement | null = null;
    let cards: HTMLElement | null | undefined;
    let listParent = doc.getElementById('map_outer')?.parentElement;
    let stopCards: (() => void) | null | undefined;
    const stopNames = keepNames(doc, (want, overridden) => {
        const list = doc.getElementById('missions_outer');
        if (list !== cards) {
            stopCards?.();
            stopCards = list && startCardNames(list, t);
            cards = list;
        }
        if (list?.parentElement) listParent = list.parentElement;
        controlNames(doc, t, want);
        const group = doc.getElementById('btn-group-building-select');
        if (group !== stations) {
            stations?.removeEventListener('keydown', stationKey);
            stations = group;
            stations?.addEventListener('keydown', stationKey);
        }
        // Only expose an unambiguous native toggle state. A game-provided state wins.
        const filters = '#missions-panel-head .mission_selection:is(button, [role="button"]), '
            + stationFilter + ':is(button, [role="button"], a[href]:not([role]))';
        for (const filter of doc.querySelectorAll(filters)) {
            const active = filter.classList.contains('btn-success');
            if (active === filter.classList.contains('btn-danger')) continue;
            if (filter instanceof HTMLAnchorElement && filter.matches(stationFilter)) {
                if (!filter.hasAttribute('role') && overridden(filter, 'role')) continue;
                want(filter, 'role', 'button');
            }
            want(filter, 'aria-pressed', String(active));
        }
        const bar = doc.getElementById('col_navbar_holder');
        if (bar) barNames(doc, bar, t, want);
    }, observe => {
        observe(doc.getElementById('col_navbar_holder'));
        observe(doc.getElementById('missions-panel-head'));
        observe(stations);
        observe(doc.getElementById('building_panel_body'), false);
        // A replaced list gets a fresh card observer; its contents are watched separately.
        observe(listParent, false);
        // A map filter button the game adds later.
        observe(doc.getElementById('map_outer'), false);
        for (const button of doc.querySelectorAll('.map-filters-btn')) observe(button);
    });
    return () => {
        stations?.removeEventListener('keydown', stationKey);
        stopNames();
        stopCards?.();
    };
}

/** The map filter button, the mission search and the sort choice show no text of their own. */
function controlNames(doc: Document, t: ReturnType<typeof wordsFor>, want: Want) {
    const controls = [['.map-filters-btn', 'mapFilters'], ['#search_input_field_missions', 'search'], ['#missions-sortable-select', 'sort']] as const;
    for (const [selector, key] of controls) {
        for (const control of doc.querySelectorAll<HTMLElement & { labels?: NodeListOf<HTMLLabelElement> }>(selector)) {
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
 */
function barNames(doc: Document, bar: HTMLElement, t: ReturnType<typeof wordsFor>, want: Want) {
    const currencies = [[/\/credits$/u, t('credits')], [/\/coins$/u, t('coins')]] as const;
    // A link whose label is shown only at some widths, and that has no named picture, is named with that label.
    const hiddenLabel = (link: Element) => {
        if (!(link instanceof HTMLElement)) return '';
        const text = (link.textContent ?? '').replace(/\s+/gu, ' ').trim();
        const named = link.matches('[aria-labelledby], [title]:not([title=""])') ||
            link.querySelector('img[alt]:not([alt=""]), svg title, [aria-label]:not([aria-label=""]), [aria-labelledby]');
        return text && !named && !link.innerText.trim() ? text : '';
    };
    // The logo names the game as the page title does.
    const brand = doc.title.split(/\s+[-–|]\s+/u)[0].trim() || doc.location?.hostname.replace(/^www\./u, '') || '';
    for (const image of bar.querySelectorAll('img')) {
        const link = image.closest<HTMLAnchorElement>('a:not(svg a)');
        const href = link?.getAttribute('href') ?? '';
        const currency = image.matches('.navbar-icon') && currencies.find(([pattern]) => pattern.test(href))?.[1];
        const label = link ? hiddenLabel(link) : '';
        if (currency) want(image, 'alt', currency);
        else if (link?.matches('.navbar-brand')) want(image, 'alt', brand);
        else if ((link ?? image.parentElement)?.innerText?.trim()) want(image, 'alt', '');
        else if (link && label) {
            want(image, 'alt', '');
            want(link, 'aria-label', label);
        }
    }
    for (const link of bar.querySelectorAll('a:not(svg a, :has(img))')) {
        const label = hiddenLabel(link);
        if (label) want(link, 'aria-label', label);
    }
}
