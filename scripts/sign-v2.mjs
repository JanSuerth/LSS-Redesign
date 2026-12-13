// The signing step needs only Node built-ins. Never import the bundle or execute it with the key present.
import { attest, verifyCandidate } from './v2-candidate.mjs';
import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function validateRelease(channel, version) {
    if (!['nightly', 'stable'].includes(channel) || typeof version !== 'string' ||
        !/^2\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/u.test(version)) throw new Error('Invalid v2 release.');
}

export function signRelease({ channel, version, source, privateKey, publicKey }) {
    validateRelease(channel, version);
    const derived = createPublicKey(privateKey).export({ format: 'jwk' });
    if (derived.crv !== 'P-256' || derived.kty !== 'EC' || derived.x !== publicKey.x || derived.y !== publicKey.y) {
        throw new Error('Signing key does not match the pinned public key.');
    }
    if (!source.startsWith(`// LSS-Redesign v${version}\n`)) throw new Error('Unexpected release header.');
    const sha256 = createHash('sha256').update(source).digest('hex');
    const data = Buffer.from(JSON.stringify(['lssr-v2', 1, channel, version, sha256]));
    const signature = sign('sha256', data, { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64');
    return { schema: 1, channel, version, sha256, signature };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [channel, version] = process.argv.slice(2);
    const dir = new URL('../.local/v2-release/', import.meta.url);
    const source = readFileSync(new URL('module.js', dir), 'utf8');
    const publicKey = JSON.parse(readFileSync(new URL('../pages-public-key.json', import.meta.url), 'utf8'));
    const files = { version, source, commit: process.env.SOURCE_SHA,
        installer: readFileSync(new URL('installer.txt', dir)),
        notes: readFileSync(new URL('changes.md', dir)) };
    if (channel === 'stable') {
        verifyCandidate(files, JSON.parse(readFileSync(new URL('manifest.json', dir))), publicKey);
    }
    const privateKey = createPrivateKey(process.env.LSS_REDESIGN_SIGNING_KEY);
    const manifest = signRelease({ channel, version, source, publicKey, privateKey });
    if (channel === 'nightly') manifest.candidate = attest(files, privateKey);
    writeFileSync(new URL('manifest.json', dir), JSON.stringify(manifest, null, 2) + '\n');
}
