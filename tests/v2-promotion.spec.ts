import { generateKeyPairSync } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { buildRelease, stableInstaller } from '../scripts/build-v2-release.mts';
import { attest, verifyCandidate } from '../scripts/v2-candidate.mts';
import { signRelease } from '../scripts/sign-v2.mts';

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

test('module updates retain the installed loader until its contents change', () => {
    const pair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const key = pair.publicKey.export({ format: 'jwk' });
    const first = stableInstaller('2.0.6', key, '// @version      1.8.18');
    expect(first).toContain('// @version      2.0.6');
    expect(stableInstaller('2.0.7', key, first) === first).toBe(true);
    for (const old of [first.replace('GM_xmlhttpRequest', 'oldGrant'), first + '// changed loader']) {
        const replacement = stableInstaller('2.0.7', key, old);
        expect(replacement).toContain('// @version      2.0.7');
        const options = replacement.match(/\}\)\((\{.+\})\);\s*$/u)?.[1];
        expect(JSON.parse(options ?? 'null')).toEqual({ channel: 'stable', version: '2.0.7', publicKey: key });
        expect(replacement === stableInstaller('2.0.7', key)).toBe(true);
    }
});
