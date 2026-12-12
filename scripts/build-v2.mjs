// Bundles LSS-Redesign v2 (src/v2/) into a local development userscript with esbuild.
//   node scripts/build-v2.mjs           writes .local/lss-redesign-v2.dev.user.js
//   node scripts/build-v2.mjs --check   bundles in memory only and fails on any error
// The release builder uses the same bundle, with the channel and version supplied at build time.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { localesFolder, readLocales } from './check-locales.mjs';

const root = new URL('../', import.meta.url);

/** The userscript header. It reuses the game hosts of the installer template, so v1 and v2 match the same pages. */
export function v2Metadata(release) {
    const template = readFileSync(new URL('installer.user.js.in', root), 'utf8');
    const matches = template.match(/^\/\/ @match\s+https:\/\/[^\s]+$/gm);
    if (!matches?.length) throw new Error('No game hosts found in the installer template.');
    return [
        '// ==UserScript==',
        ...(release ? [
            // Tampermonkey matches updates by the original unlocalized name and namespace.
            ...template.split('\n').filter(line => /^\/\/ @(name(:\S+)?|namespace)\s/u.test(line)),
            '// @description  LSS-Redesign v2 für Leitstellenspiel. Update-Kanal in den Spieleinstellungen wählen.',
            '// @description:en LSS-Redesign v2. Choose the update channel in the game.',
            '// @description:nl LSS-Redesign v2. Kies het updatekanaal in het spel.',
            `// @icon         data:image/png;base64,${readFileSync(new URL('docs/icon.png', root)).toString('base64')}`,
            `// @version      ${release.version}`,
            '// @sandbox      DOM',
            '// @downloadURL  none',
            '// @connect      github.com',
            '// @connect      release-assets.githubusercontent.com',
            '// @grant        GM_xmlhttpRequest',
        ] : [
            // Both development builds replace each other in the test profile and share GM storage.
            '// @name         LSS-Redesign (local development)',
            '// @namespace    lss-kartenlayout-dev',
            '// @description  v2 development build (src/v2/)',
            '// @version      0.0.0',
        ]),
        ...matches,
        '// @run-at       document-start',
        '// @grant        GM_addStyle',
        '// @grant        GM_getValue',
        '// @grant        GM_setValue',
        '// @grant        GM_addValueChangeListener',
        '// @grant        unsafeWindow',
        '// ==/UserScript==',
    ].join('\n');
}

/**
 * Resolves `import locales from 'lssr:locales'` (src/v2/core/words.js) to the parsed locale files (#161), so the
 * bundle carries the texts as data and a broken file fails the build.
 * @type {import('esbuild').Plugin}
 */
const localesPlugin = {
    name: 'lssr-locales',
    setup(context) {
        context.onResolve({ filter: /^lssr:locales$/ }, () => ({ path: 'locales', namespace: 'lssr-locales' }));
        context.onLoad({ filter: /.*/, namespace: 'lssr-locales' }, () => ({
            contents: JSON.stringify(readLocales()),
            loader: 'json',
            watchDirs: [localesFolder],
        }));
    },
};

/** Bundles src/v2/main.js and returns the userscript source. */
export async function buildV2() {
    return `${v2Metadata()}\n\n${await bundleV2({ channel: 'development', version: '0.0.0' })}`;
}

export async function bundleV2({ channel, version }) {
    const result = await build({
        entryPoints: [fileURLToPath(new URL('src/v2/main.js', root))],
        bundle: true,
        define: { LSSR_CHANNEL: JSON.stringify(channel), LSSR_VERSION: JSON.stringify(version) },
        format: 'iife',
        target: 'es2023',
        charset: 'utf8',
        legalComments: 'none',
        logLevel: 'silent',
        write: false,
        plugins: [localesPlugin],
    });
    return result.outputFiles[0].text;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const source = await buildV2();
    if (process.argv.includes('--check')) {
        console.log('v2 bundle builds.');
    } else {
        mkdirSync(new URL('.local/', root), { recursive: true });
        writeFileSync(new URL('.local/lss-redesign-v2.dev.user.js', root), source, 'utf8');
        console.log('Built .local/lss-redesign-v2.dev.user.js from src/v2/.');
    }
}
