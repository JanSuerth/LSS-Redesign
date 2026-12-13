// Build the same module graph as development. Only the small channel loader has userscript metadata.
import { signRelease, validateRelease } from './sign-v2.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundleV2, v2Metadata } from './build-v2.mjs';
import { loadRelease } from '../src/v2/release/loader.js';

export async function buildRelease({ channel, version, privateKey, publicKey }) {
    validateRelease(channel, version);
    const { kty, crv, x, y } = publicKey;
    if (kty !== 'EC' || crv !== 'P-256' || !x || !y) throw new Error('Invalid release public key.');
    const source = `// LSS-Redesign v${version}\n${await bundleV2({ channel, version })}`;
    const manifest = privateKey ? signRelease({ channel, version, source, privateKey, publicKey }) : undefined;
    // A prerelease ships only the signed module. Never raise the installer's Stable floor to a Nightly version.
    if (channel === 'nightly') return { source, manifest };
    const options = JSON.stringify({ channel, version, publicKey: { kty, crv, x, y } });
    const loader = `${v2Metadata({ channel, version })}\n\n(${loadRelease})(${options});\n`;
    return { source, manifest, loader };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [channel, version] = process.argv.slice(2);
    const publicKey = JSON.parse(readFileSync(new URL('../pages-public-key.json', import.meta.url), 'utf8'));
    if (channel !== 'nightly') throw new Error('Stable must be promoted from a signed Nightly.');
    validateRelease(channel, version);
    // The candidate installer is archived for promotion, never offered as a separate Nightly install.
    const { source, loader } = await buildRelease({ channel: 'stable', version, publicKey });
    const dir = new URL('../.local/v2-release/', import.meta.url);
    mkdirSync(dir, { recursive: true });
    writeFileSync(new URL('module.js', dir), source);
    writeFileSync(new URL('installer.txt', dir), loader);
}
