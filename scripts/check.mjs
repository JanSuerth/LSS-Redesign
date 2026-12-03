import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const readJSON = path => JSON.parse(read(path));
const sha256 = content => createHash('sha256').update(content).digest('hex');
const versionFormat = /^\d+\.\d+\.\d+$/;
const hashFormat = /^[a-f0-9]{64}$/;
const versionIn = source => source.toString('utf8').match(/^    const releaseVersion = '([^']+)';$/m)?.[1];
const layoutAt = commit => execFileSync('git', ['show', `${commit}:src/kartenlayout.js`],
    { cwd: fileURLToPath(root) });

const scripts = readdirSync(new URL('scripts/', root)).filter(name => name.endsWith('.mjs'));
for (const path of [
    'src/kartenlayout.js', 'src/pages-runtime.js', 'src/behavior-probe.js', 'leitstellenspiel-kartenlayout.user.js',
    'docs/pages-test.user.js', 'docs/module-probe.js',
    ...scripts.map(name => `scripts/${name}`),
]) {
    execFileSync(process.execPath, ['--check', fileURLToPath(new URL(path, root))]);
}
execFileSync(process.execPath, ['--check'], { input: read('installer.user.js.in') });

const pages = readJSON('docs/layout-release.json');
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
const diagnostic = read('docs/pages-test.user.js').toString('utf8');
const probeDigest = createHash('sha256').update(read('docs/module-probe.js')).digest('base64');
assert(diagnostic.includes(`module.integrity = 'sha256-${probeDigest}'`), 'Diagnostic module integrity');
const hosts = source => [...source.matchAll(/^\/\/ @match\s+(\S+)/gm)].map(match => match[1]).sort();
assert.deepEqual(hosts(diagnostic), hosts(read('installer.user.js.in').toString('utf8')), 'Diagnostic game hosts');

const key = createPublicKey({ format: 'jwk', key: readJSON('pages-public-key.json') });
assert(verify('sha256', Buffer.from(JSON.stringify([pages.schema, pages.version, pages.sha256])),
    { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(pages.signature, 'base64')), 'Pages signature');

const legacy = readJSON('release.json');
assert.equal(legacy.schema, 1, 'Legacy manifest schema');
assert.match(legacy.commit, /^[a-f0-9]{40}$/);
assert.match(legacy.version, versionFormat);
assert.match(legacy.sha256, hashFormat);
const legacyLayout = layoutAt(legacy.commit);
assert.equal(sha256(legacyLayout), legacy.sha256, 'Legacy release digest');
assert.equal(versionIn(legacyLayout), legacy.version, 'Legacy layout version');

const installer = read('leitstellenspiel-kartenlayout.user.js').toString('utf8');
const embeddedKey = JSON.parse(installer.match(/const publicKey = (\{[^\n]+\});/)?.[1] ?? 'null');
assert.deepEqual(embeddedKey, readJSON('pages-public-key.json'), 'Installer verification key');
const pin = installer.match(/^\/\/ @require +https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/([a-f0-9]{40})\/src\/kartenlayout\.js#sha256=([a-f0-9]{64})$/m);
assert(pin, 'Installer fallback pin');
const fallback = pin[1] === legacy.commit ? legacyLayout : layoutAt(pin[1]);
assert.equal(sha256(fallback), pin[2], 'Installer fallback digest');
assert.equal(versionIn(fallback), installer.match(/const fallbackVersion = '([^']+)';/)?.[1],
    'Installer fallback version');

console.log('Syntax, Pages signature, published module, and pinned layouts verified.');
