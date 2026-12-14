// The second signature binds the exact Nightly artifacts to their source commit for promotion.
// Never evaluate downloaded JavaScript in the release job.
import { createHash, createPublicKey, sign, verify } from 'node:crypto';
import type { JsonWebKey, KeyObject } from 'node:crypto';
import type { signRelease } from './sign-v2.mts';
import assert from 'node:assert/strict';

interface CandidateFiles {
    version: string;
    commit: string;
    source: string;
    installer: string | Buffer;
    notes: string | Buffer;
}

type CandidateManifest = Omit<ReturnType<typeof signRelease>, 'channel'> & { channel: string, candidate: string };

function payload({ version, commit, source, installer, notes }: CandidateFiles) {
    assert.match(commit, /^[a-f0-9]{40}$/);
    const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
    return Buffer.from(JSON.stringify(['lssr-v2-candidate', 1, version, commit,
        digest(source), digest(installer), digest(notes)]));
}

export function attest(files: CandidateFiles, privateKey: KeyObject) {
    return sign('sha256', payload(files), { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64');
}

export function verifyCandidate(files: CandidateFiles, manifest: CandidateManifest, publicKey: JsonWebKey) {
    const key = createPublicKey({ format: 'jwk', key: publicKey });
    const check = (data: Buffer, signature: string) => verify('sha256', data, { key, dsaEncoding: 'ieee-p1363' },
        Buffer.from(signature, 'base64'));
    assert.equal(manifest.schema, 1);
    assert.equal(manifest.channel, 'nightly');
    assert.equal(manifest.version, files.version);
    assert.equal(manifest.sha256, createHash('sha256').update(files.source).digest('hex'));
    assert(check(Buffer.from(JSON.stringify(['lssr-v2', 1, 'nightly', files.version, manifest.sha256])),
        manifest.signature), 'Invalid Nightly manifest signature');
    assert(check(payload(files), manifest.candidate), 'Nightly candidate differs from the signed build');
}
