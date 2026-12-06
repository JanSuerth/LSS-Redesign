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
    '// @run-at       document-end',
    '// @grant        GM_addStyle',
    '// @grant        GM_getValue',
    '// @grant        GM_setValue',
    '// @grant        GM_addValueChangeListener',
    '// @grant        GM_registerMenuCommand',
    '// @grant        unsafeWindow',
    '// ==/UserScript==',
].join('\n');

const { source } = buildLayout();
const outputDirectory = new URL('.local/', root);
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(new URL('lss-redesign.dev.user.js', outputDirectory),
    `${metadata}\n\n${source}\nlssRedesignStart('local');\n`, 'utf8');
console.log('Built .local/lss-redesign.dev.user.js from the working copy.');
