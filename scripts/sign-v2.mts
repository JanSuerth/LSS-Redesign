// The signing step needs only Node built-ins. Never import the bundle or execute it with the key present.
import type { JsonWebKey, KeyObject } from 'node:crypto';
import { attest, verifyCandidate } from './v2-candidate.mts';
import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export type Channel = 'nightly' | 'stable';

export interface SigningInput {
    channel: string;
    version: string;
    source: string;
    privateKey: KeyObject;
    publicKey: JsonWebKey;
}

export function validateRelease(channel: string, version: string): asserts channel is Channel {
    if ((channel !== 'nightly' && channel !== 'stable') || typeof version !== 'string' ||
        !/^2\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/u.test(version)) throw new Error('Invalid v2 release.');
}

export function signRelease({ channel, version, source, privateKey, publicKey }: SigningInput) {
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
    const commit = process.env.SOURCE_SHA;
    const signingKey = process.env.LSS_REDESIGN_SIGNING_KEY;
    if (!commit || !signingKey) throw new Error('Missing source commit or signing key.');
    const files = { version, source, commit,
        installer: readFileSync(new URL('installer.txt', dir)),
        notes: readFileSync(new URL('changes.md', dir)) };
    if (channel === 'stable') {
        verifyCandidate(files, JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8')), publicKey);
    }
    const privateKey = createPrivateKey(signingKey);
    const release = signRelease({ channel, version, source, publicKey, privateKey });
    const manifest = channel === 'nightly' ? { ...release, candidate: attest(files, privateKey) } : release;
    writeFileSync(new URL('manifest.json', dir), JSON.stringify(manifest, null, 2) + '\n');
}
