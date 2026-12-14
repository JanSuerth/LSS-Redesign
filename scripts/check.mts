import { stripTypeScriptTypes } from 'node:module';
import type { PagesRelease } from './build-catalog.mts';
import type { JsonWebKey } from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { installerFile, installerURL, migrationFile } from './v2-installer.mts';
import { readNotes } from './release.mts';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root));
const readJSON = <T,>(path: string): T => JSON.parse(read(path).toString('utf8'));
const sha256 = (content: Buffer) => createHash('sha256').update(content).digest('hex');
const versionFormat = /^\d+\.\d+\.\d+$/;
const hashFormat = /^[a-f0-9]{64}$/;
const versionIn = (source: Buffer) => source.toString('utf8').match(/^    const releaseVersion = '([^']+)';$/m)?.[1];
const layoutAt = (commit: string) => execFileSync('git', ['show', `${commit}:src/kartenlayout.js`],
    { cwd: fileURLToPath(root) });

const installer = read(installerFile).toString('utf8');
const v2Installer = /^\/\/ @version +2\./m.test(installer);
const v2Only = v2Installer && process.argv[2] === '--v2-only';
const scripts = readdirSync(new URL('scripts/', root)).filter(name => name.endsWith('.mts') || name.endsWith('.mjs'));
for (const path of [
    ...(v2Only ? [] : ['src/kartenlayout.js', 'src/pages-runtime.js']),
    installerFile,
    ...scripts.map(name => `scripts/${name}`),
]) {
    // Node 24's --check parses .mts files as JavaScript. Strip types without loading or running the scripts.
    if (path.endsWith('.mts')) {
        try {
            const input = stripTypeScriptTypes(read(path).toString('utf8'));
            execFileSync(process.execPath, ['--input-type=module', '--check'], { input });
        } catch (cause) {
            throw new Error(`Syntax check failed for ${path}`, { cause });
        }
    } else {
        execFileSync(process.execPath, ['--check', fileURLToPath(new URL(path, root))]);
    }
}
execFileSync(process.execPath, ['--check'], { input: read('installer.user.js.in') });

// The v2 locale files match English (#161). The check needs the yaml package from npm ci; this script stays free of
// dependencies for the publish workflow, so it skips the check there. CI also runs it through build-v2.mts --check.
if (existsSync(new URL('node_modules/yaml/package.json', root))) {
    execFileSync(process.execPath, [fileURLToPath(new URL('scripts/check-locales.mts', root))], { stdio: 'inherit' });
} else {
    console.log('Locale files not checked: run npm ci first.');
}

// Pull requests describe changes in changes/; the release workflow turns them into versions.
readNotes();

const hosts = (source: string) => [...source.matchAll(/^\/\/ @match\s+(\S+)/gm)].map(match => match[1]).sort();
const installerTemplate = read('installer.user.js.in').toString('utf8');
// Published installers can predate a host change. Compare the newly built release only.
if (process.argv[2] === '--v2-installer') {
    const candidate = read(installerFile).toString('utf8');
    assert.deepEqual(hosts(candidate), hosts(installerTemplate), 'New installer game hosts');
    assert.equal(candidate, read('.local/v2-release/lss-redesign-v2.user.js').toString('utf8'), 'Release asset');
}

const installerIdentity = (source: string) => [...source.matchAll(/^\/\/ @(name|namespace)[ \t]+(.+)$/gm)]
    .map(([, key, value]) => `${key}: ${value.trim()}`).sort();
const installedIdentity = ['name: Leitstellenspiel – Kartenlayout', 'namespace: lss-kartenlayout'];
assert.deepEqual(installerIdentity(installerTemplate), installedIdentity,
    'Tampermonkey direct updates use the published base name and namespace');
assert.deepEqual(installerIdentity(installer), installedIdentity, 'Generated installer preserves the Tampermonkey identity');
const displayNames = [...installerTemplate.matchAll(/^\/\/ @name:([^\s:]+)[ \t]+(.+)$/gm)];
assert(displayNames.length > 0 && displayNames.every(([, , name]) => name === 'LSS-Redesign'),
    'The Tampermonkey display name is LSS-Redesign in every listed language');
assert.equal(new Set(displayNames.map(([, locale]) => locale)).size, displayNames.length,
    'Each Tampermonkey display language appears once');
function checkV2Installer(source: string) {
    execFileSync(process.execPath, ['--check'], { input: source });
    assert.deepEqual(installerIdentity(source), installedIdentity);
    assert(hosts(source).length > 0, 'Published installer game hosts');
    const version = source.match(/^\/\/ @version +(.+)$/m)?.[1];
    assert.match(version ?? '', /^2\.\d+\.\d+$/);
    const options = JSON.parse(source.match(/\}\)\((\{.+\})\);\s*$/)?.[1] ?? 'null');
    assert.deepEqual(options, { channel: 'stable', version, publicKey: readJSON('pages-public-key.json') });
    for (const field of ['updateURL', 'downloadURL']) {
        const urls = [...source.matchAll(new RegExp(`^// @${field} +(.+)$`, 'gm'))];
        assert.deepEqual(urls.map(match => match[1]), [installerURL]);
    }
}

if (v2Installer) {
    checkV2Installer(installer);
    assert(read(migrationFile).equals(read(installerFile)), 'The 2.0.5 update URL serves the shared installer');
    if (v2Only) {
        console.log('Syntax and v2 installer verified. Frozen v1 checks skipped.');
        process.exit(0);
    }
}

// src/kartenlayout.js is the published file and must match its parts in src/layout/.
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-layout.mts', root)), '--check'], { stdio: 'inherit' });

const pages = readJSON<PagesRelease>('docs/layout-release.json');
assert.equal(pages.schema, 1, 'Pages manifest schema');
assert.match(pages.version, versionFormat);
assert.match(pages.sha256, hashFormat);
assert.match(pages.signature, /^[A-Za-z0-9+/]{86}==$/);
const published = read(`docs/layouts/${pages.version}-${pages.sha256}.js`);
assert.equal(sha256(published), pages.sha256, 'Published module digest');
assert.equal(versionIn(published), pages.version, 'Published layout version');
execFileSync(process.execPath, ['--input-type=module', '--check'], { input: published });

for (const name of readdirSync(new URL('docs/layouts/', root))) {
    const match = /^(\d+\.\d+\.\d+)-([a-f0-9]{64})\.js$/.exec(name);
    assert(match, `Unexpected layout artifact: ${name}`);
    const content = read(`docs/layouts/${name}`);
    assert.equal(sha256(content), match[2], `Retained module digest: ${name}`);
    assert.equal(versionIn(content), match[1], `Retained module version: ${name}`);
    execFileSync(process.execPath, ['--input-type=module', '--check'], { input: content });
}

const key = createPublicKey({ format: 'jwk', key: readJSON<JsonWebKey>('pages-public-key.json') });
assert(verify('sha256', Buffer.from(JSON.stringify([pages.schema, pages.version, pages.sha256])),
    { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(pages.signature, 'base64')), 'Pages signature');

const catalog = readJSON<{ schema: number, releases: PagesRelease[] }>('docs/layout-catalog.json');
assert.equal(catalog.schema, 1, 'Catalog schema');
assert(Array.isArray(catalog.releases) && catalog.releases.length > 0 && catalog.releases.length <= 100, 'Catalog entries');
assert.equal(new Set(catalog.releases.map(release => release.version)).size, catalog.releases.length, 'Unique catalog versions');
for (const release of catalog.releases) {
    assert.equal(release.schema, 1);
    assert.match(release.version, versionFormat);
    assert.match(release.sha256, hashFormat);
    assert.match(release.signature, /^[A-Za-z0-9+/]{86}==$/);
    assert(verify('sha256', Buffer.from(JSON.stringify([1, release.version, release.sha256])),
        { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(release.signature, 'base64')), `Catalog signature: ${release.version}`);
    assert.equal(sha256(read(`docs/layouts/${release.version}-${release.sha256}.js`)), release.sha256, 'Catalog module');
}
assert(catalog.releases.some(release => release.version === pages.version && release.sha256 === pages.sha256), 'Current Pages release in catalog');

const legacy = readJSON<{ schema: number, commit: string, version: string, sha256: string }>('release.json');
assert.equal(legacy.schema, 1, 'Legacy manifest schema');
assert.match(legacy.commit, /^[a-f0-9]{40}$/);
assert.match(legacy.version, versionFormat);
assert.match(legacy.sha256, hashFormat);
const legacyLayout = layoutAt(legacy.commit);
assert.equal(sha256(legacyLayout), legacy.sha256, 'Legacy release digest');
assert.equal(versionIn(legacyLayout), legacy.version, 'Legacy layout version');

if (!v2Installer) {
    const embeddedKey = JSON.parse(installer.match(/const publicKey = (\{[^\n]+\});/)?.[1] ?? 'null');
    assert.deepEqual(embeddedKey, readJSON('pages-public-key.json'), 'Installer verification key');
    const embeddedCatalog = installer.match(/const bundledCatalog = (\{[^\n]+\});/);
    if (embeddedCatalog) {
        for (const release of JSON.parse(embeddedCatalog[1]).releases) {
            assert(catalog.releases.some(item => item.version === release.version && item.sha256 === release.sha256 &&
                item.signature === release.signature), 'Installer embeds published signed catalog entries');
        }
        assert(installer.includes('function lssRedesignVersionPicker('), 'Installer includes independent recovery picker');
    }
    const pin = installer.match(/^\/\/ @require +https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/([a-f0-9]{40})\/src\/kartenlayout\.js#sha256=([a-f0-9]{64})$/m);
    assert(pin, 'Installer fallback pin');
    const fallback = pin[1] === legacy.commit ? legacyLayout : layoutAt(pin[1]);
    assert.equal(sha256(fallback), pin[2], 'Installer fallback digest');
    assert.equal(versionIn(fallback), installer.match(/const fallbackVersion = '([^']+)';/)?.[1],
        'Installer fallback version');
}

console.log('Syntax, Pages signature, published module, and pinned layouts verified.');
