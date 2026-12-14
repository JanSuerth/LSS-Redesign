import { restyledBody } from '../skins/tokens.ts';
// SimModus on the overview (#157, #156): while a restyled skin is chosen, the mission list becomes the SimModus
// list and the other panels take the SimDispatcher look. The styles are scoped to the skin on the body, so only the
// list's own parts are mounted and torn down when the player switches skins.
import type { Module } from '../../core/modules.ts';
import { use } from '../../core/services.ts';
import { storeFor } from '../../core/storage.ts';
import { wordsFor } from '../../core/words.ts';
import { mountBuildings } from './buildings.ts';
import { applyCompact, applyMissionStatus, compactKey, missionStatusKey, listCss } from './list.ts';
import { mountList } from './mount.ts';
import { startTypeDetails } from './type-details.ts';
import { panelsCss } from './panels.ts';

export const sim: Module = {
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
        if (missionsOuter) {
            applyMissionStatus(document, store.get(missionStatusKey));
            store.watch(missionStatusKey, value => applyMissionStatus(document, value));
            applyCompact(document, store.get(compactKey));
            store.watch(compactKey, value => applyCompact(document, value));
        }
        const style = document.createElement('style');
        style.id = 'lssr-sim-style';
        style.textContent = panelsCss(words) + (missionsOuter ? listCss : '');
        document.head.append(style);
        // The radio lists carry their section names for assistive technology; the visible names come from CSS.
        for (const [id, name] of [['radio_messages_important', words.radio[0]], ['radio_messages', words.radio[1]]]) {
            const list = document.getElementById(id);
            if (list && !list.hasAttribute('aria-label')) list.setAttribute('aria-label', name);
        }
        let teardowns: (() => void)[] | null = null;
        const follow = () => {
            const restyle = document.body.matches(restyledBody);
            if (restyle && !teardowns) {
                teardowns = [mountBuildings(document, store, words)];
                if (missionsOuter) teardowns.push(mountList(document, missionsOuter));
            } else if (!restyle && teardowns) {
                for (const teardown of teardowns) teardown();
                teardowns = null;
            }
        };
        use('skins', skins => {
            follow();
            skins.subscribe(follow);
        });
    },
};
