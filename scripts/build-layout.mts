// Builds src/kartenlayout.js from the parts in src/layout/. The parts are consecutive sections of the body of
// lssRedesignStart and are joined in file-name order. The joined file stays at its published path because the
// installer, the Pages signature and the pinned fallback check all read src/kartenlayout.js from Git.
//
//   node scripts/build-layout.mts          write src/kartenlayout.js
//   node scripts/build-layout.mts --check  fail if src/kartenlayout.js is out of date
//
// On main, the publish workflow builds and commits src/kartenlayout.js after parts change, so a pull request
// may leave it untouched. Release builds call assertLayoutAt() to sign or bundle only a matching commit.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const partsDirectory = new URL('src/layout/', root);
const bundlePath = new URL('src/kartenlayout.js', root);
const opening = 'function lssRedesignStart(installerVersion, updates, platform) {\n';
const closing = '}\n';

const partName = /^\d{2}-[a-z0-9-]+\.js$/;

export function layoutParts() {
    return readdirSync(partsDirectory).filter(name => partName.test(name)).sort()
        .map(name => ({ name, source: readFileSync(new URL(name, partsDirectory), 'utf8') }));
}

// Returns the joined source and where each part starts (1-based line in the joined file).
export function buildLayout(parts = layoutParts()) {
    let text = opening;
    let line = 2;
    const map = [];
    for (const { name, source } of parts) {
        if (!source.endsWith('\n')) throw new Error(`src/layout/${name} must end with a newline.`);
        map.push({ name, line });
        text += source;
        line += source.split('\n').length - 1;
    }
    return { source: text + closing, map };
}

// Throws unless src/kartenlayout.js at the commit is exactly the join of src/layout/ at the same commit.
// Commits from before the split have no parts and pass unchanged.
export function assertLayoutAt(commit: string) {
    const git = (args: string[]) => execFileSync('git', args, { cwd: fileURLToPath(root), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    let listing = '';
    try {
        listing = git(['ls-tree', '--name-only', `${commit}:src/layout`]);
    } catch {
        return;
    }
    const names = listing.split('\n').filter(name => partName.test(name)).sort();
    if (!names.length) return;
    const parts = names.map(name => ({ name, source: git(['show', `${commit}:src/layout/${name}`]) }));
    if (git(['show', `${commit}:src/kartenlayout.js`]) !== buildLayout(parts).source) {
        throw new Error(`src/kartenlayout.js at ${commit} does not match src/layout/. Use the commit that built it.`);
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const { source } = buildLayout();
    if (process.argv.includes('--check')) {
        if (readFileSync(bundlePath, 'utf8') !== source) {
            console.error('src/kartenlayout.js is out of date. Run: node scripts/build-layout.mts');
            process.exit(1);
        }
    } else {
        writeFileSync(bundlePath, source, 'utf8');
        console.log('Built src/kartenlayout.js from src/layout/.');
    }
}
