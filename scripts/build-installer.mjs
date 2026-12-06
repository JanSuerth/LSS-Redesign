import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assertLayoutAt } from './build-layout.mjs';

const args = process.argv.slice(2);
const releaseOnly = args[0] === '--release';
const [repository, commit, packageVersion] = args;
const repositoryPattern = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?\/[a-z\d_.-]+$/i;
const commitPattern = /^[a-f\d]{40}$/;
const versionPattern = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;

if (!commitPattern.test(commit ?? '') || (releaseOnly ? args.length !== 2 :
    args.length !== 3 || !repositoryPattern.test(repository ?? '') ||
    !versionPattern.test(packageVersion ?? ''))) {
    console.error('Aufruf: node scripts/build-installer.mjs --release VOLLSTÄNDIGER-COMMIT');
    console.error('Oder:   node scripts/build-installer.mjs BESITZER/REPO VOLLSTÄNDIGER-COMMIT PAKET-VERSION');
    process.exit(1);
}

const root = new URL('../', import.meta.url);
const sourcePath = 'src/kartenlayout.js';
const installerName = 'leitstellenspiel-kartenlayout.user.js';
assertLayoutAt(commit);
const blob = execFileSync('git', ['show', `${commit}:${sourcePath}`], { cwd: fileURLToPath(root) });
const sha256 = createHash('sha256').update(blob).digest('hex');
const layoutVersion = blob.toString('utf8').match(/^    const releaseVersion = '([^']+)';$/m)?.[1];
if (!versionPattern.test(layoutVersion ?? '')) {
    console.error('Im Layout-Code fehlt eine gültige releaseVersion.');
    process.exit(1);
}

// release.json bleibt für bereits installierte Fassungen mit eigenem Updatekanal verfügbar.
const release = { schema: 1, version: layoutVersion, commit, sha256 };
writeFileSync(new URL('release.json', root), `${JSON.stringify(release, null, 2)}\n`, 'utf8');
console.log(`Erstellt: release.json (${layoutVersion})`);

if (!releaseOnly) {
    const rawUrl = `https://raw.githubusercontent.com/${repository}`;
    const [owner, shortName] = repository.split('/');
    const pagesHost = `${owner.toLowerCase()}.github.io`;
    const { kty, crv, x, y } = JSON.parse(readFileSync(new URL('pages-public-key.json', root), 'utf8'));
    const publicKey = { kty, crv, x, y };
    const template = readFileSync(new URL('installer.user.js.in', root), 'utf8');
    const installer = template
        .replace('__VERSION_PICKER_SOURCE__', () => readFileSync(new URL('src/version-picker.js', root), 'utf8'))
        .replace('__LAYOUT_CATALOG__', () => JSON.stringify(JSON.parse(readFileSync(new URL('docs/layout-catalog.json', root), 'utf8'))))
        .replaceAll('__PACKAGE_VERSION__', packageVersion)
        .replaceAll('__INSTALLER_URL__', `${rawUrl}/main/${installerName}`)
        .replace('__ICON_URL__', `https://${pagesHost}/${shortName}/icon.png`)
        .replace('__PAGES_HOST__', pagesHost)
        .replace('__PAGES_BASE__', `https://${pagesHost}/${shortName}`)
        .replace('__PAGES_PUBLIC_KEY__', JSON.stringify(publicKey))
        .replace('__FALLBACK_LAYOUT_VERSION__', layoutVersion)
        .replace('__SOURCE_URL__', `${rawUrl}/${commit}/${sourcePath}`)
        .replace('__SOURCE_SHA256__', sha256);
    writeFileSync(new URL(installerName, root), installer, 'utf8');
    console.log(`Erstellt: ${installerName} (Paket ${packageVersion}, Layout ${layoutVersion})`);
}
