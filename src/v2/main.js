// Entry point of LSS-Redesign v2, bundled into the userscript by scripts/build-v2.mjs.
// v2 is built next to v1 (src/layout/); only one of them runs in the game at a time.
import { release } from './core/release.ts';
import { pageOf, sameOriginTop } from './core/page.ts';
import { startModules } from './core/modules.ts';
import { modules } from './modules/index.js';

function start() {
    if (!sameOriginTop()) return;
    const page = pageOf(location, window.top !== window.self, document);
    // Marks every page v2 runs on, for the test browser and for checks against v1.
    document.documentElement.dataset.lssrV2 = page;
    document.documentElement.dataset.lssrVersion = release.version;
    document.documentElement.dataset.lssrChannel = release.channel;
    startModules(modules, { page, document });
}

// The userscript runs at document-start. The game renders the page on the server, and deferred scripts run before
// DOMContentLoaded, so the native markup is complete when the modules start.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
