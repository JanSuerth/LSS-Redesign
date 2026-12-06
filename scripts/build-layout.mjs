// Builds src/kartenlayout.js from the parts in src/layout/. The parts are consecutive sections of the body of
// lssRedesignStart and are joined in file-name order. The joined file stays at its published path because the
// installer, the Pages signature and the pinned fallback check all read src/kartenlayout.js from Git.
//
//   node scripts/build-layout.mjs          write src/kartenlayout.js
//   node scripts/build-layout.mjs --check  fail if src/kartenlayout.js is out of date
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const partsDirectory = new URL('src/layout/', root);
const bundlePath = new URL('src/kartenlayout.js', root);
const opening = 'function lssRedesignStart(installerVersion, updates, platform) {\n';
const closing = '}\n';

export function layoutParts() {
    return readdirSync(partsDirectory).filter(name => /^\d{2}-[a-z0-9-]+\.js$/.test(name)).sort()
        .map(name => ({ name, source: readFileSync(new URL(name, partsDirectory), 'utf8') }));
}

// Returns the joined source and where each part starts (1-based line in the joined file).
export function buildLayout() {
    let text = opening;
    let line = 2;
    const map = [];
    for (const { name, source } of layoutParts()) {
        if (!source.endsWith('\n')) throw new Error(`src/layout/${name} must end with a newline.`);
        map.push({ name, line });
        text += source;
        line += source.split('\n').length - 1;
    }
    return { source: text + closing, map };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const { source } = buildLayout();
    if (process.argv.includes('--check')) {
        if (readFileSync(bundlePath, 'utf8') !== source) {
            console.error('src/kartenlayout.js is out of date. Run: node scripts/build-layout.mjs');
            process.exit(1);
        }
    } else {
        writeFileSync(bundlePath, source, 'utf8');
        console.log('Built src/kartenlayout.js from src/layout/.');
    }
}
