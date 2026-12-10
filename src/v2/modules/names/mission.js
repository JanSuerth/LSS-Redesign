// Names in the mission window (taken from v1): the head's progress bar has neither name nor value, the mission's
// state picture has no text, and so have the equipment icon before a vehicle's equipment load and the vehicle table's
// search toggle. The icon on the special rights button only repeats its label.
import { wordsFor } from '../../core/words.js';
import { progressOf, stateOf } from './cards.js';
import { keepNames } from './own.js';

/**
 * @param {Document} doc
 * @returns {() => void} Removes the module's names.
 */
export function startMissionNames(doc) {
    const t = wordsFor(doc, 'names');
    const states = { rot: t('unattended'), gelb: t('attended'), gruen: t('met') };
    return keepNames(doc, want => {
        const bar = /** @type {HTMLElement | null} */ (doc.querySelector('#mission_progress_info .progress > .progress-bar[role="progressbar"]'));
        if (bar) {
            if (!bar.matches('[aria-labelledby], [title]:not([title=""])')) want(bar, 'aria-label', t('progress'));
            // The bar draws the work still left; it is exposed as the progress made, unless the game gives another range.
            const scale = (bar.getAttribute('aria-valuemin') ?? '0') === '0' && (bar.getAttribute('aria-valuemax') ?? '100') === '100';
            const done = scale ? progressOf(bar) : undefined;
            if (done !== undefined) {
                want(bar, 'aria-valuemin', '0');
                want(bar, 'aria-valuemax', '100');
                want(bar, 'aria-valuenow', String(done));
            }
        }
        // The picture tells whether the required units are there, which the progress alone does not.
        const state = doc.querySelector('#mission_general_info > div > img:only-child');
        const name = state && states[stateOf(state.getAttribute('src'))];
        if (name) want(state, 'alt', name);
        for (const icon of doc.querySelectorAll('#sonderrechte_switch > img')) {
            if (icon.parentElement?.textContent.trim()) want(icon, 'alt', '');
        }
        for (const icon of doc.querySelectorAll('.capacity-info > img:first-child')) {
            if (/(?:^|\/)equipment(?:_dark)?\.(?:png|svg)(?:\?.*)?$/u.test(icon.getAttribute('src') ?? '')) want(icon, 'alt', t('equipment'));
        }
        for (const link of doc.querySelectorAll('a.show_hide_search')) {
            const named = link.matches('[aria-labelledby], [title]:not([title=""])') || link.querySelector('img[alt]:not([alt=""]), svg title, [aria-label]:not([aria-label=""]), [aria-labelledby]');
            if (!link.textContent.trim() && !named) want(link, 'aria-label', t('searchVehicles'));
        }
    }, observe => {
        observe(doc.getElementById('mission_general_info'));
        observe(doc.getElementById('mission_progress_info'));
        observe(doc.getElementById('mission-form'));
        // The game builds parts of the window late.
        observe(doc.body, false);
    });
}
