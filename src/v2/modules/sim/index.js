// SimModus on the overview (#157, #156): while the SimModus skin is chosen, the mission list becomes the SimModus
// list and the other panels take the SimDispatcher look. The styles are scoped to the skin on the body, so only the
// list's own parts are mounted and torn down when the player switches skins.
import { use } from '../../core/services.js';
import { listCss } from './list.js';
import { mountList } from './mount.js';
import { panelsCss } from './panels.js';

/** @type {import('../../core/modules.js').Module} */
export const sim = {
    id: 'sim',
    pages: ['overview'],
    start({ document }) {
        const missionsOuter = document.getElementById('missions_outer');
        const style = document.createElement('style');
        style.id = 'lssr-sim-style';
        style.textContent = panelsCss + (missionsOuter ? listCss : '');
        document.head.append(style);
        if (!missionsOuter) return;
        /** @type {(() => void) | null} */
        let teardown = null;
        const follow = id => {
            if (id === 'sim' && !teardown) teardown = mountList(document, missionsOuter);
            else if (id !== 'sim' && teardown) {
                teardown();
                teardown = null;
            }
        };
        use('skins', service => {
            const skins = /** @type {import('../skins/index.js').SkinService} */ (service);
            follow(skins.current());
            skins.subscribe(follow);
        });
    },
};
