import { generateKeyPairSync } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { buildRelease } from '../scripts/build-v2-release.mjs';
import { attest, verifyCandidate } from '../scripts/v2-candidate.mjs';
import { signRelease } from '../scripts/sign-v2.mjs';

test('Stable re-signs exactly the tested Nightly and rejects substituted artifacts', async () => {
    const pair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const keys = { privateKey: pair.privateKey, publicKey: pair.publicKey.export({ format: 'jwk' }) };
    const version = '2.0.17';
    const nightly = await buildRelease({ ...keys, version, channel: 'nightly' });
    const stable = await buildRelease({ ...keys, version, channel: 'stable' });
    expect(stable.source === nightly.source).toBe(true);
    const files = { version, source: nightly.source, commit: 'a'.repeat(40), installer: stable.loader, notes: 'Changes' };
    const manifest = { ...nightly.manifest, candidate: attest(files, keys.privateKey) };
    verifyCandidate(files, manifest, keys.publicKey);
    const promoted = signRelease({ ...keys, version, source: files.source, channel: 'stable' });
    expect(promoted.sha256).toBe(manifest.sha256);
    expect(promoted.channel).toBe('stable');
    for (const change of [{ installer: 'changed' }, { notes: 'changed' }, { commit: 'b'.repeat(40) },
        { source: 'changed' }, { version: '2.0.18' }]) {
        expect(() => verifyCandidate({ ...files, ...change }, manifest, keys.publicKey)).toThrow();
    }
    for (const change of [{ channel: 'stable' }, { signature: promoted.signature }, { candidate: promoted.signature }]) {
        expect(() => verifyCandidate(files, { ...manifest, ...change }, keys.publicKey)).toThrow();
    }
});
