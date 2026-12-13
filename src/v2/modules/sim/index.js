// SimModus on the overview (#157, #156): while the SimModus skin is chosen, the mission list becomes the SimModus
// list and the other panels take the SimDispatcher look. The styles are scoped to the skin on the body, so only the
// list's own parts are mounted and torn down when the player switches skins.
import { use } from '../../core/services.js';
import { storeFor } from '../../core/storage.js';
import { wordsFor } from '../../core/words.js';
import { mountBuildings } from './buildings.js';
import { listCss } from './list.js';
import { mountList } from './mount.js';
import { startTypeDetails } from './type-details.js';
import { panelsCss } from './panels.js';

/** @type {import('../../core/modules.js').Module} */
export const sim = {
    id: 'sim',
    pages: ['overview', 'mission'],
    start({ page, document }) {
        if (page === 'mission') {
            startTypeDetails(document);
            return;
        }
        const t = wordsFor(document, 'sim');
        const words = { radio: t.list('radio'), vehicles: t('vehicles') };
        const store = storeFor(location.hostname);
        const missionsOuter = document.getElementById('missions_outer');
        const style = document.createElement('style');
        style.id = 'lssr-sim-style';
        style.textContent = panelsCss(words) + (missionsOuter ? listCss : '');
        document.head.append(style);
        // The radio lists carry their section names for assistive technology; the visible names come from CSS.
        for (const [id, name] of [['radio_messages_important', words.radio[0]], ['radio_messages', words.radio[1]]]) {
            const list = document.getElementById(id);
            if (list && !list.hasAttribute('aria-label')) list.setAttribute('aria-label', name);
        }
        /** @type {Array<() => void> | null} */
        let teardowns = null;
        const follow = id => {
            if (id === 'sim' && !teardowns) {
                teardowns = [mountBuildings(document, store, words)];
                if (missionsOuter) teardowns.push(mountList(document, missionsOuter));
            } else if (id !== 'sim' && teardowns) {
                for (const teardown of teardowns) teardown();
                teardowns = null;
            }
        };
        use('skins', service => {
            const skins = /** @type {import('../skins/index.js').SkinService} */ (service);
            follow(skins.current());
            skins.subscribe(follow);
        });
    },
};
