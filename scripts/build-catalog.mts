import { execFileSync } from 'node:child_process';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Every entry carries its original signature; no private key is needed to archive it.
const root = new URL('../', import.meta.url);
const key = createPublicKey({ format: 'jwk', key: JSON.parse(readFileSync(new URL('pages-public-key.json', root), 'utf8')) });
const git = (args: string[]) => execFileSync('git', args, { cwd: fileURLToPath(root), encoding: 'utf8' });

export interface PagesRelease {
    schema: number;
    version: string;
    sha256: string;
    signature: string;
}

const manifests: PagesRelease[] = git(['log', '--format=%H', '--', 'docs/layout-release.json']).trim().split('\n').filter(Boolean)
    .map(commit => JSON.parse(git(['show', `${commit}:docs/layout-release.json`])));
manifests.unshift(JSON.parse(readFileSync(new URL('docs/layout-release.json', root), 'utf8')));
const entries = new Map<string, PagesRelease>();
for (const manifest of manifests) {
    const { schema, version, sha256, signature } = manifest;
    if (schema !== 1 || !/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/.test(version) ||
        !/^[a-f0-9]{64}$/.test(sha256) || !/^[A-Za-z0-9+/]{86}==$/.test(signature)) throw new Error('Invalid historical release');
    if (!verify('sha256', Buffer.from(JSON.stringify([1, version, sha256])),
        { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64'))) throw new Error(`Invalid signature: ${version}`);
    const module = readFileSync(new URL(`docs/layouts/${version}-${sha256}.js`, root));
    if (createHash('sha256').update(module).digest('hex') !== sha256) throw new Error(`Invalid module: ${version}`);
    const previous = entries.get(version);
    if (previous && previous.sha256 !== sha256) throw new Error(`Conflicting immutable release: ${version}`);
    entries.set(version, { schema, version, sha256, signature });
}
// This protocol supports the retained 1.8.4+ layouts; older files remain immutable.
const compare = (a: string, b: string) => {
    const left = a.split('.').map(Number), right = b.split('.').map(Number);
    return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
};
const releases = [...entries.values()].filter(release => compare(release.version, '1.8.4') >= 0)
    .sort((a, b) => compare(b.version, a.version));
writeFileSync(new URL('docs/layout-catalog.json', root), JSON.stringify({ schema: 1, releases }, null, 2) + '\n');
console.log(`Archived ${releases.length} individually signed releases in docs/layout-catalog.json.`);
