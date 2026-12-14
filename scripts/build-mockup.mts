import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { transformSync } from 'esbuild';

const source = new URL('../design/sim-mode/', import.meta.url);
const output = new URL('../.local/sim-mode/', import.meta.url);
const template = readFileSync(new URL('mockup.html.in', source), 'utf8');
const marker = '<!-- MOCKUP_SCRIPT -->';
if (template.split(marker).length !== 2) throw new Error('The mockup template needs exactly one script marker.');

const { code } = transformSync(readFileSync(new URL('mockup.ts', source), 'utf8'), {
    loader: 'ts',
    target: 'es2023',
    charset: 'utf8',
    sourcefile: 'design/sim-mode/mockup.ts',
});
mkdirSync(output, { recursive: true });
writeFileSync(new URL('mockup.html', output), template.replace(marker, () => `<script>\n${code}</script>`));
console.log('Built .local/sim-mode/mockup.html.');
