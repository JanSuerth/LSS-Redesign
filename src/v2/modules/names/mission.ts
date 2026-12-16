// Names in the mission window (taken from v1): the head's progress bar has neither name nor value, the mission's
// state picture has no text, and so have the equipment icon before a vehicle's equipment load and the vehicle table's
// search toggle. The icon on the special rights button only repeats its label.
import { wordsFor } from '../../core/words.ts';
import { progressOf, stateDescription } from './cards.ts';
import { keepNames } from './own.ts';

/** Names the mission's controls and returns a function that removes those names. */
export function startMissionNames(doc: Document): () => void {
    const t = wordsFor(doc, 'names');
    const describeState = stateDescription(t);
    return keepNames(doc, want => {
        const reply = doc.querySelector<HTMLInputElement | HTMLTextAreaElement>('#new_mission_reply #mission_reply_content');
        const heading = doc.querySelector('#new_mission_reply #h2_write_feedback');
        if (reply && heading?.textContent?.trim() && !reply.labels?.length && !reply.matches('[aria-label], [title]:not([title=""])')) {
            want(reply, 'aria-labelledby', heading.id);
        }
        const bar = doc.querySelector<HTMLElement>('#mission_progress_info .progress > .progress-bar[role="progressbar"]');
        if (bar) {
            if (!bar.matches('[aria-labelledby], [title]:not([title=""])')) want(bar, 'aria-label', t('remainingWork'));
            // The bar draws the work still left; expose that same remaining share, unless the game gives another range.
            const scale = (bar.getAttribute('aria-valuemin') ?? '0') === '0' && (bar.getAttribute('aria-valuemax') ?? '100') === '100';
            const done = scale ? progressOf(bar) : undefined;
            if (done !== undefined) {
                want(bar, 'aria-valuemin', '0');
                want(bar, 'aria-valuemax', '100');
                want(bar, 'aria-valuenow', String(100 - done));
            }
        }
        // The picture tells whether the required units are there, which the progress alone does not.
        const state = doc.querySelector('#mission_general_info > div > img:only-child');
        if (state) {
            const description = describeState(state);
            if (description !== undefined) want(state, 'alt', description);
        }
        for (const icon of doc.querySelectorAll('#sonderrechte_switch > img')) {
            if (icon.parentElement?.textContent?.trim()) want(icon, 'alt', '');
        }
        for (const icon of doc.querySelectorAll('.capacity-info > img:first-child')) {
            if (/(?:^|\/)equipment(?:_dark)?\.(?:png|svg)(?:\?.*)?$/u.test(icon.getAttribute('src') ?? '')) want(icon, 'alt', t('equipment'));
        }
        for (const link of doc.querySelectorAll('a.show_hide_search')) {
            const named = link.matches('[aria-labelledby], [title]:not([title=""])') || link.querySelector('img[alt]:not([alt=""]), svg title, [aria-label]:not([aria-label=""]), [aria-labelledby]');
            if (!link.textContent?.trim() && !named) want(link, 'aria-label', t('searchVehicles'));
        }
    }, observe => {
        observe(doc.getElementById('mission_general_info'));
        observe(doc.getElementById('mission_progress_info'));
        observe(doc.getElementById('mission-form'));
        observe(doc.getElementById('new_mission_reply'));
        observe(doc.getElementById('new_mission_reply')?.parentElement, false);
        observe(doc.getElementById('col_right'), false);
        // The game builds parts of the window late.
        observe(doc.body, false);
    });
}
