// Bundles LSS-Redesign v2 (src/v2/) into a local development userscript with esbuild.
//   node scripts/build-v2.mts           writes .local/lss-redesign-v2.dev.user.js
//   node scripts/build-v2.mts --check   bundles in memory only and fails on any error
// The release builder uses the same bundle, with the channel and version supplied at build time.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { installerURL } from './v2-installer.mts';
import { build, type Plugin } from 'esbuild';
import { localesFolder, readLocales } from './check-locales.mts';

const root = new URL('../', import.meta.url);

/** The userscript header. It reuses the game hosts of the installer template, so v1 and v2 match the same pages. */
export function v2Metadata(release?: { version: string }) {
    const template = readFileSync(new URL('installer.user.js.in', root), 'utf8');
    const matches = template.match(/^\/\/ @match\s+https:\/\/[^\s]+$/gm);
    if (!matches?.length) throw new Error('No game hosts found in the installer template.');
    return [
        '// ==UserScript==',
        ...(release ? [
            // Retain the original identity so Tampermonkey updates the existing entry.
            ...template.replace('__PACKAGE_VERSION__', release.version)
                .replace('__ICON_URL__', 'https://jansuerth.github.io/LSS-Redesign/icon.png')
                .split('\n').filter(line => /^\/\/ @((name|description)(:\S+)?|namespace|version|icon)\s/u.test(line)),
            '// @sandbox      DOM',
            `// @updateURL    ${installerURL}`,
            `// @downloadURL  ${installerURL}`,
            '// @connect      github.com',
            '// @connect      api.github.com',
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
 * Resolves `import locales from 'lssr:locales'` (src/v2/core/words.ts) to the parsed locale files (#161), so the
 * bundle carries the texts as data and a broken file fails the build.
 */
const localesPlugin: Plugin = {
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

/** Bundles src/v2/main.ts and returns the userscript source. */
export async function buildV2() {
    return `${v2Metadata()}\n\n${await bundleV2({ channel: 'development', version: '0.0.0' })}`;
}

export async function bundleV2({ channel, version, notes = [] }: { channel: 'development' | 'nightly' | 'stable', version: string, notes?: readonly string[] }) {
    const result = await build({
        entryPoints: [fileURLToPath(new URL('src/v2/main.ts', root))],
        bundle: true,
        // The verified manifest supplies the running channel. Promotion preserves the module bytes.
        define: { LSSR_CHANNEL: channel === 'development' ? '"development"' : 'LSSR_ACTIVE_CHANNEL',
            LSSR_VERSION: JSON.stringify(version),
            LSSR_NOTES: JSON.stringify(notes),
            LSSR_NOTES_ID: JSON.stringify(createHash('sha256').update(JSON.stringify([...notes].sort())).digest('hex')) },
        format: 'iife',
        target: 'es2023',
        // The type checker is strict without changing the execution mode of the userscript.
        tsconfigRaw: { compilerOptions: { alwaysStrict: false } },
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
