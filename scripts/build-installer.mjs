import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [repository, commit, version] = process.argv.slice(2);
const repositoryPattern = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?\/[a-z\d_.-]+$/i;
const commitPattern = /^[a-f\d]{40}$/i;
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

if (process.argv.length !== 5 || !repositoryPattern.test(repository ?? '') ||
    !commitPattern.test(commit ?? '') || !versionPattern.test(version ?? '')) {
    console.error('Aufruf: node scripts/build-installer.mjs BESITZER/REPO VOLLSTÄNDIGER-COMMIT VERSION');
    process.exit(1);
}

const root = new URL('../', import.meta.url);
const sourcePath = 'src/kartenlayout.js';
const installerName = 'leitstellenspiel-kartenlayout.user.js';
const blob = execFileSync('git', ['show', `${commit}:${sourcePath}`], { cwd: fileURLToPath(root) });
const sha256 = createHash('sha256').update(blob).digest('hex');
const rawUrl = `https://raw.githubusercontent.com/${repository}`;
const template = readFileSync(new URL('installer.user.js.in', root), 'utf8');
const installer = template
    .replace('__VERSION__', version)
    .replaceAll('__INSTALLER_URL__', `${rawUrl}/main/${installerName}`)
    .replace('__SOURCE_URL__', `${rawUrl}/${commit}/${sourcePath}`)
    .replace('__SOURCE_SHA256__', sha256);

writeFileSync(new URL(installerName, root), installer, 'utf8');
console.log(`Erstellt: ${installerName} (${version})`);
