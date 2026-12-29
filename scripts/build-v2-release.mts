// Build the same module graph as development. Only the small channel loader has userscript metadata.
import { signRelease, validateRelease, type SigningInput } from './sign-v2.mts';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { bundleV2, v2Metadata } from './build-v2.mts';
import { releaseNotes } from './v2-notes.mts';
import { installerFile } from './v2-installer.mts';

const root = new URL('../', import.meta.url);

// Keep Tampermonkey's version and the loader floor unchanged for module-only releases.
// Regenerate with the installed version first so any real change (including grants or key) is detected.
export function stableInstaller(version: string, publicKey: SigningInput['publicKey'], published = '') {
    const { outputFiles } = buildSync({
        absWorkingDir: fileURLToPath(root),
        stdin: {
            contents: "export { loadRelease } from './src/v2/release/loader.ts';",
            resolveDir: fileURLToPath(root),
        },
        bundle: true,
        format: 'iife',
        globalName: 'lssrInstaller',
        target: 'es2023',
        tsconfigRaw: { compilerOptions: { alwaysStrict: false } },
        charset: 'utf8',
        legalComments: 'none',
        write: false,
    });
    const render = (value: string) => {
        const options = JSON.stringify({ channel: 'stable', version: value, publicKey });
        return `${v2Metadata({ version: value })}\n\n(options => {\n${outputFiles[0].text}return lssrInstaller.loadRelease(options);\n})(${options});\n`;
    };
    const installed = published.match(/^\/\/ @version +(2\.\d+\.\d+)$/m)?.[1];
    if (installed && render(installed) === published) return published;
    return render(version);
}

type BuildOptions = Omit<SigningInput, 'source' | 'privateKey'> & {
    privateKey?: SigningInput['privateKey'];
    published?: string;
    notes?: readonly string[];
};

type BuiltRelease = { source: string, manifest?: ReturnType<typeof signRelease>, loader?: string };
type SignedRelease = BuiltRelease & { manifest: ReturnType<typeof signRelease> };
type SignedOptions = BuildOptions & Pick<SigningInput, 'privateKey'>;

export function buildRelease(options: SignedOptions & { channel: 'stable' }): Promise<SignedRelease & { loader: string }>;
export function buildRelease(options: SignedOptions): Promise<SignedRelease>;
export function buildRelease(options: BuildOptions & { channel: 'stable' }): Promise<BuiltRelease & { loader: string }>;
export function buildRelease(options: BuildOptions): Promise<BuiltRelease>;
export async function buildRelease({ channel, version, privateKey, publicKey, published, notes }: BuildOptions): Promise<BuiltRelease> {
    validateRelease(channel, version);
    const { kty, crv, x, y } = publicKey;
    if (kty !== 'EC' || crv !== 'P-256' || !x || !y) throw new Error('Invalid release public key.');
    const source = `// LSS-Redesign v${version}\n${await bundleV2({ channel, version, notes })}`;
    const manifest = privateKey ? signRelease({ channel, version, source, privateKey, publicKey }) : undefined;
    // A prerelease ships only the signed module. Never raise the installer's Stable floor to a Nightly version.
    if (channel === 'nightly') return { source, manifest };
    const loader = stableInstaller(version, { kty, crv, x, y }, published);
    return { source, manifest, loader };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [channel, version, previous] = process.argv.slice(2);
    const publicKey = JSON.parse(readFileSync(new URL('../pages-public-key.json', import.meta.url), 'utf8'));
    if (channel !== 'nightly') throw new Error('Stable must be promoted from a signed Nightly.');
    validateRelease(channel, version);
    // The candidate installer is archived for promotion, never offered as a separate Nightly install.
    const published = readFileSync(new URL('../' + installerFile, import.meta.url), 'utf8');
    const notes = releaseNotes(previous);
    const { source, loader } = await buildRelease({ channel: 'stable', version, publicKey, published, notes });
    const dir = new URL('../.local/v2-release/', import.meta.url);
    mkdirSync(dir, { recursive: true });
    const markdown = notes.map(line => '- ' + line).join('\n') || 'No new player-facing changes.';
    writeFileSync(new URL('changes.md', dir), markdown + '\n');
    writeFileSync(new URL('module.js', dir), source);
    writeFileSync(new URL('installer.txt', dir), loader);
}
