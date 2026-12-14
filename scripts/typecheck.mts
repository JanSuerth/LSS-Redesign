// Checks the v1 JavaScript, then checks v2, tooling and tests in strict mode. The parts in src/layout/ are not complete scripts,
// so they are joined first and each error is reported at its part and line.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildLayout } from './build-layout.mts';

const root = new URL('../', import.meta.url);
const { source, map } = buildLayout();
mkdirSync(new URL('.local/typecheck/', root), { recursive: true });
writeFileSync(new URL('.local/typecheck/kartenlayout.js', root), source, 'utf8');

const tsc = fileURLToPath(new URL('node_modules/typescript/bin/tsc', root));
let output = '';
let failed = false;
try {
    execFileSync(process.execPath, [tsc, '-p', fileURLToPath(new URL('tsconfig.v1.json', root)), '--pretty', 'false'],
        { cwd: fileURLToPath(root), encoding: 'utf8' });
} catch (error) {
    failed = true;
    if (!(error instanceof Error && 'stdout' in error && 'stderr' in error)) throw error;
    output = `${error.stdout ?? ''}${error.stderr ?? ''}`;
}
const located = output.replace(/^\.local\/typecheck\/kartenlayout\.js\((\d+),(\d+)\)/gmu, (whole, line, column) => {
    const part = map.findLast(entry => entry.line <= Number(line));
    return part ? `src/layout/${part.name}(${Number(line) - part.line + 1},${column})` : whole;
});
if (failed) {
    process.stdout.write(located);
    process.exit(1);
}
console.log('v1 JavaScript type check passed.');
for (const [name, config] of [['v2', 'tsconfig.json'], ['scripts', 'tsconfig.scripts.json'], ['tests', 'tsconfig.tests.json']]) {
    try {
        execFileSync(process.execPath, [tsc, '-p', fileURLToPath(new URL(config, root)), '--pretty', 'false'],
            { cwd: fileURLToPath(root), stdio: 'inherit' });
    } catch (error) {
        if (!(error instanceof Error && 'status' in error && typeof error.status === 'number')) throw error;
        process.exit(error.status);
    }
    console.log(`Strict ${name} type check passed.`);
}
