// The changelog tab of the LSSR window (#159). The signed module carries the same player-facing lines as its GitHub
// release, so they can be read offline. New notes open once on the overview.
import { release } from '../../core/release.ts';
import type { Store } from '../../core/storage.ts';
import type { wordsFor } from '../../core/words.ts';

type Text = ReturnType<typeof wordsFor>['text'];

const releases = 'https://github.com/JanSuerth/LSS-Redesign/releases';
// The ID comes from the notes alone, so promoting the same notes to Stable does not show them again.
const seenKey = () => 'changelog.seen.' + LSSR_NOTES_ID;

export function fillChangelog(doc: Document, panel: HTMLElement, t: Text) {
    const development = release.channel === 'development';
    if (!development) {
        const heading = doc.createElement('h3');
        heading.textContent = t('channel_' + release.channel) + ' · v' + release.version;
        panel.append(heading);
    }
    if (LSSR_NOTES.length) {
        const list = doc.createElement('ul');
        list.lang = 'en';
        for (const line of LSSR_NOTES) {
            list.append(Object.assign(doc.createElement('li'), { textContent: line }));
        }
        panel.append(list);
    } else if (!development) {
        panel.append(Object.assign(doc.createElement('p'), { textContent: t('changelogEmpty') }));
    }
    const suffix = release.channel === 'nightly' ? '-nightly' : '';
    panel.append(Object.assign(doc.createElement('a'), {
        href: development ? releases : releases + '/tag/v' + release.version + suffix,
        target: '_blank', rel: 'noopener noreferrer',
        textContent: t(development ? 'changelogAll' : 'changelogLink'),
    }));
}

export function markChangelogSeen(store: Store) {
    if (LSSR_NOTES.length && !store.get(seenKey())) store.set(seenKey(), true);
}

/** Waits for a visible overview. The lock serialises the read and first display across tabs of one origin. */
export function showNewChanges(doc: Document, store: Store, show: () => void) {
    if (!LSSR_NOTES.length || store.get(seenKey())) return;
    const check = () => {
        if (doc.hidden) return;
        doc.removeEventListener('visibilitychange', request);
        if (!store.get(seenKey())) show();
    };
    const request = () => {
        if (doc.hidden) return;
        if (navigator.locks) void navigator.locks.request('lssr-changelog', check);
        else check();
    };
    doc.addEventListener('visibilitychange', request);
    request();
}
