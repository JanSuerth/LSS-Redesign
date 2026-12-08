import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildLayout } from './build-layout.mjs';

const root = new URL('../', import.meta.url);
const template = readFileSync(new URL('installer.user.js.in', root), 'utf8');
const matches = template.match(/^\/\/ @match\s+https:\/\/[^\s]+$/gm);
if (!matches?.length) throw new Error('No game hosts found in the installer template.');

const metadata = [
    '// ==UserScript==',
    '// @name         LSS-Redesign (local development)',
    '// @namespace    lss-kartenlayout-dev',
    '// @version      0.0.0',
    ...matches,
    '// @run-at       document-start',
    '// @grant        GM_addStyle',
    '// @grant        GM_getValue',
    '// @grant        GM_setValue',
    '// @grant        GM_addValueChangeListener',
    '// @grant        GM_registerMenuCommand',
    '// @grant        unsafeWindow',
    '// ==/UserScript==',
].join('\n');

// Like the installer, the build starts at document-start and hides the game's mission window until the layout has
// replaced it, so the player never sees the unstyled window or the standard one before the SimModus window. The
// layout itself starts once the document is parsed. The last line stays `lssRedesignWhenReady();`: the extension
// tests wrap it to wait for their fixtures.
const start = `
const lssRedesignReveal = (() => {
    if (!/^\\/missions\\/\\d+\\/?$/.test(location.pathname)) return () => {};
    const viewSetting = (key, fallback) => GM_getValue(\`\${location.origin}:\${key}\`, GM_getValue(key, fallback));
    const areaSetting = area => {
        const saved = viewSetting(\`area.\${area}\`, null);
        return typeof saved === 'boolean' ? saved : viewSetting('ansichtsmodus', 'layout') !== 'off';
    };
    const style = (areaSetting('redesign') && viewSetting('einsatzfensterOptik', true) !== false) ||
        (areaSetting('layout') && viewSetting('einsatzfensterModus', 'standard') === 'sim')
        ? GM_addStyle('body:has(#missionH1):not(.lssw-mission, .lssw-sim) { visibility: hidden !important; }')
        : null;
    return () => style?.remove();
})();
function lssRedesignLocal() {
    try {
        lssRedesignStart('local');
    } finally {
        lssRedesignReveal();
    }
}
function lssRedesignWhenReady() {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lssRedesignLocal, { once: true });
    else lssRedesignLocal();
}
lssRedesignWhenReady();
`;

const { source } = buildLayout();
const outputDirectory = new URL('.local/', root);
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(new URL('lss-redesign.dev.user.js', outputDirectory), `${metadata}\n\n${source}\n${start}`, 'utf8');
console.log('Built .local/lss-redesign.dev.user.js from the working copy.');
