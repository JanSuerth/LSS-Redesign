import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const template = readFileSync(new URL('installer.user.js.in', root), 'utf8');
const matches = template.match(/^\/\/ @match\s+https:\/\/[^\s]+$/gm);
if (!matches?.length) throw new Error('No game hosts found in the installer template.');
const metadata = [
    '// ==UserScript==',
    '// @name         LSS-Redesign behavior observer',
    '// @name:de      LSS-Redesign Prüfhelfer',
    '// @namespace    lss-redesign-behavior-observer',
    '// @version      0.2.0',
    '// @description  Player-invoked, read-only observations of the current view. No uploads.',
    ...matches,
    '// @run-at       document-idle',
    '// @grant        GM_registerMenuCommand',
    '// ==/UserScript==',
].join('\n');
mkdirSync(new URL('.local/', root), { recursive: true });
writeFileSync(new URL('.local/lss-redesign.behavior.user.js', root),
    `${metadata}\n\n${readFileSync(new URL('src/behavior-probe.js', root), 'utf8')}`);
console.log('Built .local/lss-redesign.behavior.user.js. Run Check this view from the Tampermonkey menu.');
