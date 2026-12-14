import { execFileSync } from 'node:child_process';
import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assertLayoutAt } from './build-layout.mts';

const [commit] = process.argv.slice(2);
const keyFile = process.env.LSS_REDESIGN_SIGNING_KEY_FILE;
if (process.argv.length !== 3 || !/^[0-9a-f]{40}$/.test(commit ?? '') || !keyFile) {
    console.error('Aufruf: LSS_REDESIGN_SIGNING_KEY_FILE=PFAD node scripts/build-pages.mts VOLLSTÄNDIGER-COMMIT');
    process.exit(1);
}

const root = new URL('../', import.meta.url);
const gitFile = (path: string) => execFileSync('git', ['show', `${commit}:${path}`],
    { cwd: fileURLToPath(root), encoding: 'utf8' });
assertLayoutAt(commit);
const layout = gitFile('src/kartenlayout.js');
const version = layout.match(/^    const releaseVersion = '([^']+)';$/m)?.[1];
if (!version || !/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/.test(version)) {
    throw new Error('Das Layout enthält keine gültige Versionsnummer.');
}

const privateKey = createPrivateKey(readFileSync(keyFile));
const publicKey = JSON.parse(readFileSync(new URL('pages-public-key.json', root), 'utf8'));
const derived = createPublicKey(privateKey).export({ format: 'jwk' });
if (publicKey.kty !== 'EC' || publicKey.crv !== 'P-256' ||
    derived.crv !== publicKey.crv || derived.x !== publicKey.x || derived.y !== publicKey.y) {
    throw new Error('Der Signaturschlüssel passt nicht zum öffentlichen Schlüssel des Installers.');
}

const module = layout + '\n' + gitFile('src/pages-runtime.js');
const sha256 = createHash('sha256').update(module).digest('hex');
const manifestPath = new URL('docs/layout-release.json', root);
if (existsSync(manifestPath)) {
    const previous = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const parts = version.split('.').map(Number);
    const old = previous.version.split('.').map(Number);
    const difference = parts.findIndex((part, i) => part !== old[i]);
    if (difference < 0 ? sha256 !== previous.sha256 : parts[difference] < old[difference]) {
        throw new Error('Erhöhe releaseVersion, bevor du ein geändertes Modul veröffentlichst.');
    }
}

const layouts = new URL('docs/layouts/', root);
mkdirSync(layouts, { recursive: true });
writeFileSync(new URL(`${version}-${sha256}.js`, layouts), module);
const data = Buffer.from(JSON.stringify([1, version, sha256]));
const signature = sign('sha256', data, { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64');
writeFileSync(manifestPath, JSON.stringify({ schema: 1, version, sha256, signature }, null, 2) + '\n');
console.log(`Signiertes Pages-Layout ${version} erstellt.`);
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-catalog.mts', root))], { stdio: 'inherit' });
