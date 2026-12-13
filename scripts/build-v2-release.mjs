// Build the same module graph as development. Only the small channel loader has userscript metadata.
import { signRelease, validateRelease } from './sign-v2.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundleV2, v2Metadata } from './build-v2.mjs';
import { installerFile } from './v2-installer.mjs';
import { loadRelease } from '../src/v2/release/loader.js';

// Keep Tampermonkey's version and the loader floor unchanged for module-only releases.
// Regenerate with the installed version first so any real change (including grants or key) is detected.
export function stableInstaller(version, publicKey, published = '') {
    const render = value => {
        const options = JSON.stringify({ channel: 'stable', version: value, publicKey });
        return `${v2Metadata({ version: value })}\n\n(${loadRelease})(${options});\n`;
    };
    const installed = published.match(/^\/\/ @version +(2\.\d+\.\d+)$/m)?.[1];
    if (installed && render(installed) === published) return published;
    return render(version);
}

export async function buildRelease({ channel, version, privateKey, publicKey, published }) {
    validateRelease(channel, version);
    const { kty, crv, x, y } = publicKey;
    if (kty !== 'EC' || crv !== 'P-256' || !x || !y) throw new Error('Invalid release public key.');
    const source = `// LSS-Redesign v${version}\n${await bundleV2({ channel, version })}`;
    const manifest = privateKey ? signRelease({ channel, version, source, privateKey, publicKey }) : undefined;
    // A prerelease ships only the signed module. Never raise the installer's Stable floor to a Nightly version.
    if (channel === 'nightly') return { source, manifest };
    const loader = stableInstaller(version, { kty, crv, x, y }, published);
    return { source, manifest, loader };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [channel, version] = process.argv.slice(2);
    const publicKey = JSON.parse(readFileSync(new URL('../pages-public-key.json', import.meta.url), 'utf8'));
    if (channel !== 'nightly') throw new Error('Stable must be promoted from a signed Nightly.');
    validateRelease(channel, version);
    // The candidate installer is archived for promotion, never offered as a separate Nightly install.
    const published = readFileSync(new URL('../' + installerFile, import.meta.url), 'utf8');
    const { source, loader } = await buildRelease({ channel: 'stable', version, publicKey, published });
    const dir = new URL('../.local/v2-release/', import.meta.url);
    mkdirSync(dir, { recursive: true });
    writeFileSync(new URL('module.js', dir), source);
    writeFileSync(new URL('installer.txt', dir), loader);
}
