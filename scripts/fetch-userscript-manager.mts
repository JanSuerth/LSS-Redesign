// Downloads the Chrome Web Store build of Tampermonkey into .local/ for local extension tests.
// The extension is third-party software: it stays in the ignored .local/ directory and is never committed.
//
// CI checks the reviewed CRX digest before extraction. Local setup also records the version and
// digest so maintainers can review Web Store updates without changing the CI pin first.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const extensionId = 'dhdgffkkebhmkfjojejmpbldmpobfkfo';
const directory = fileURLToPath(new URL('../.local/extensions/', import.meta.url));
const target = join(directory, 'tampermonkey');
const url = 'https://clients2.google.com/service/update2/crx?response=redirect&prodversion=159.0'
    + `&acceptformat=crx3&x=id%3D${extensionId}%26uc`;

const response = await fetch(url);
if (!response.ok) throw new Error(`Download failed with HTTP ${response.status}.`);
const crx = Buffer.from(await response.arrayBuffer());
if (crx.toString('latin1', 0, 4) !== 'Cr24' || crx.readUInt32LE(4) !== 3) {
    throw new Error('The download is not a CRX3 package.');
}
const sha256 = createHash('sha256').update(crx).digest('hex');

const expected = process.env.TAMPERMONKEY_SHA256;
if ((process.env.CI || expected !== undefined) && expected !== sha256) {
    throw new Error(`Unrecognized Tampermonkey CRX (SHA-256 ${sha256}). Review the package before updating the CI pin.`);
}

mkdirSync(directory, { recursive: true });
const staging = mkdtempSync(join(directory, '.staging-'));
try {
    const archive = join(staging, 'package.zip');
    const unpacked = join(staging, 'tampermonkey');
    writeFileSync(archive, crx.subarray(12 + crx.readUInt32LE(8)));
    mkdirSync(unpacked);
    execFileSync('unzip', ['-q', archive, '-d', unpacked]);
    const manifest: { manifest_version: number; version: string } = JSON.parse(readFileSync(join(unpacked, 'manifest.json'), 'utf8'));
    if (manifest.manifest_version !== 3) throw new Error(`Expected a Manifest V3 package, got v${manifest.manifest_version}.`);
    rmSync(target, { recursive: true, force: true });
    renameSync(unpacked, target);
    writeFileSync(join(directory, 'tampermonkey.json'), `${JSON.stringify({
        version: manifest.version, sha256, source: url, downloadedAt: new Date().toISOString(),
    }, null, 2)}\n`);
    console.log(`Tampermonkey ${manifest.version} is ready in .local/extensions/tampermonkey/ (CRX SHA-256 ${sha256}).`);
} finally {
    rmSync(staging, { recursive: true, force: true });
}
