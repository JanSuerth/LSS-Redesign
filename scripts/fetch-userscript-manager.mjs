// Downloads the Chrome Web Store build of Tampermonkey into .local/ for local extension tests.
// The extension is third-party software: it stays in the ignored .local/ directory and is never committed.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const extensionId = 'dhdgffkkebhmkfjojejmpbldmpobfkfo';
const root = new URL('../', import.meta.url);
const target = new URL('.local/extensions/tampermonkey/', root);
const archive = new URL('.local/extensions/tampermonkey.zip', root);
const url = 'https://clients2.google.com/service/update2/crx?response=redirect&prodversion=159.0'
    + `&acceptformat=crx3&x=id%3D${extensionId}%26uc`;

const response = await fetch(url);
if (!response.ok) throw new Error(`Download failed with HTTP ${response.status}.`);
const crx = Buffer.from(await response.arrayBuffer());
if (crx.toString('latin1', 0, 4) !== 'Cr24' || crx.readUInt32LE(4) !== 3) {
    throw new Error('The download is not a CRX3 package.');
}
const zip = crx.subarray(12 + crx.readUInt32LE(8));

mkdirSync(new URL('.local/extensions/', root), { recursive: true });
writeFileSync(archive, zip);
rmSync(target, { recursive: true, force: true });
mkdirSync(target);
execFileSync('unzip', ['-q', fileURLToPath(archive), '-d', fileURLToPath(target)]);
rmSync(archive);

const manifest = JSON.parse(readFileSync(new URL('manifest.json', target), 'utf8'));
console.log(`Tampermonkey ${manifest.version} (manifest v${manifest.manifest_version}) is ready in .local/extensions/tampermonkey/.`);
