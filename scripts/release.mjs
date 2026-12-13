// Assigns version numbers at release time. Pull requests never choose a version; they add a note in changes/
// (see changes/README.md). A release collects the notes of one component, picks the next version, writes the
// changelog, the README highlights and, for the layout, the in-game notes, then deletes the collected notes.
//
//   node scripts/release.mjs check                       validate the notes in changes/
//   node scripts/release.mjs guard BASE_REF              fail if this branch changed a layout version by hand
//   node scripts/release.mjs layout [auto|patch|minor|major] [--notes FILE]
//   node scripts/release.mjs installer [auto|patch|minor|major] [--notes FILE]
//
// The layout release runs in the "Release and publish layout" workflow on main, one at a time, so two
// branches can no longer claim the same number. --notes writes the release notes as Markdown.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const changes = new URL('changes/', root);
const read = path => readFileSync(new URL(path, root), 'utf8');
const write = (path, text) => writeFileSync(new URL(path, root), text, 'utf8');
const git = args => execFileSync('git', args, { cwd: fileURLToPath(root), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const versionPattern = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;
const levels = ['patch', 'minor', 'major'];
const languages = ['de', 'en', 'nl'];
const components = ['layout', 'installer'];
const noteName = /^[a-z0-9][a-z0-9-]*\.json$/;
const keys = new Set(['component', 'bump', 'changelog', 'readme', 'notes']);

const layoutVersionLine = /^    const releaseVersion = '([^']+)';$/m;
const installerVersionLine = /^    const installerVersion = '([^']+)';$/m;
const currentNotesLine = '            version: releaseVersion,\n';

function lines(file, field, value) {
    if (!Array.isArray(value) || !value.length ||
        !value.every(line => typeof line === 'string' && line.trim() === line && line && !/[\r\n]/.test(line))) {
        throw new Error(`changes/${file}: "${field}" must be a non-empty list of single-line texts.`);
    }
}

function validate(file, note) {
    if (!note || typeof note !== 'object' || Array.isArray(note)) throw new Error(`changes/${file}: expected an object.`);
    for (const key of Object.keys(note)) {
        if (!keys.has(key)) throw new Error(`changes/${file}: unknown field "${key}".`);
    }
    if (!components.includes(note.component)) throw new Error(`changes/${file}: "component" must be layout or installer.`);
    if (note.bump !== undefined && !levels.includes(note.bump)) throw new Error(`changes/${file}: "bump" must be patch, minor or major.`);
    lines(file, 'changelog', note.changelog);
    if (note.readme !== undefined) lines(file, 'readme', note.readme);
    if (note.notes !== undefined) {
        if (note.component !== 'layout') throw new Error(`changes/${file}: only layout notes have in-game "notes".`);
        const given = Object.keys(note.notes ?? {}).sort().join();
        if (given !== [...languages].sort().join()) throw new Error(`changes/${file}: "notes" needs exactly ${languages.join(', ')}.`);
        for (const language of languages) lines(file, `notes.${language}`, note.notes[language]);
    }
}

export function readNotes() {
    let names;
    try {
        names = readdirSync(changes);
    } catch {
        return [];
    }
    return names.filter(name => name.endsWith('.json')).sort().map(file => {
        if (!noteName.test(file)) throw new Error(`changes/${file}: use lowercase letters, digits and hyphens.`);
        let note;
        try {
            note = JSON.parse(readFileSync(new URL(file, changes), 'utf8'));
        } catch (error) {
            throw new Error(`changes/${file}: ${error.message}`);
        }
        validate(file, note);
        return { file, ...note };
    });
}

const compare = (a, b) => {
    const x = a.split('.').map(Number);
    const y = b.split('.').map(Number);
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

const next = (version, level) => {
    const [major, minor, patch] = version.split('.').map(Number);
    if (level === 'major') return `${major + 1}.0.0`;
    if (level === 'minor') return `${major}.${minor + 1}.0`;
    return `${major}.${minor}.${patch + 1}`;
};

const quote = text => `'${text.replaceAll('\\', '\\\\').replaceAll('\'', '\\\'')}'`;

function replaceOnce(text, search, replacement, what) {
    const count = text.split(search).length - 1;
    if (count !== 1) throw new Error(`Expected one ${what}, found ${count}.`);
    return text.replace(search, () => replacement);
}

function insertAfter(text, anchor, insertion, what) {
    return replaceOnce(text, anchor, anchor + insertion, what);
}

function section(heading, items) {
    return `### ${heading}\n\n${items.map(item => `- ${item}`).join('\n')}\n\n`;
}

export function release(component, requested = 'auto') {
    if (!components.includes(component)) throw new Error('Choose layout or installer.');
    const notes = readNotes().filter(note => note.component === component);
    if (!notes.length) throw new Error(`There are no ${component} notes in changes/ to release.`);
    const needed = levels[Math.max(...notes.map(note => levels.indexOf(note.bump ?? 'patch')))];
    const level = requested === 'auto' ? needed : requested;
    if (!levels.includes(level)) throw new Error('Choose auto, patch, minor or major.');
    if (levels.indexOf(level) < levels.indexOf(needed)) throw new Error(`A note asks for at least a ${needed} release.`);

    const changelog = notes.flatMap(note => note.changelog);
    const readme = notes.flatMap(note => note.readme ?? note.changelog);
    let version;

    if (component === 'layout') {
        const core = read('src/layout/01-core.js');
        const current = core.match(layoutVersionLine)?.[1];
        const published = JSON.parse(read('docs/layout-release.json')).version;
        if (!versionPattern.test(current ?? '')) throw new Error('src/layout/01-core.js has no valid releaseVersion.');
        if (compare(current, published) > 0) {
            throw new Error(`Layout ${current} is not signed yet (Pages has ${published}). Publish it before the next release.`);
        }
        version = next(compare(current, published) < 0 ? published : current, level);
        write('src/layout/01-core.js', core.replace(layoutVersionLine, `    const releaseVersion = '${version}';`));

        // The newest in-game entry carries releaseVersion; it keeps its own number from now on.
        let inGame = replaceOnce(read('src/layout/05-release-notes.js'), currentNotesLine,
            `            version: ${quote(current)},\n`, 'in-game entry with version: releaseVersion');
        const texts = notes.filter(note => note.notes);
        if (texts.length) {
            const entry = ['        {', '            version: releaseVersion,'];
            for (const language of languages) {
                entry.push(`            ${language}: [`,
                    ...texts.flatMap(note => note.notes[language]).map(text => `                ${quote(text)},`), '            ],');
            }
            entry.push('        },', '');
            inGame = insertAfter(inGame, '    const releases = [\n', entry.join('\n'), 'release list');
        }
        write('src/layout/05-release-notes.js', inGame);
        write('CHANGELOG.md', insertAfter(read('CHANGELOG.md'), '## Layout\n\n', section(version, changelog), 'Layout heading'));
        write('README.md', insertAfter(read('README.md'), '## Changelog\n\n', section(`Layout ${version}`, readme), 'Changelog heading'));
    } else {
        const template = read('installer.user.js.in');
        const current = template.match(installerVersionLine)?.[1];
        if (!versionPattern.test(current ?? '')) throw new Error('installer.user.js.in has no valid installerVersion.');
        version = next(current, level);
        write('installer.user.js.in', template.replace(installerVersionLine, `    const installerVersion = '${version}';`));
        write('CHANGELOG.md', insertAfter(read('CHANGELOG.md'), '## Tampermonkey installer\n\n', section(version, changelog), 'installer heading'));
        write('README.md', insertAfter(read('README.md'), '## Changelog\n\n', section(`Installer ${version}`, readme), 'Changelog heading'));
    }

    for (const note of notes) rmSync(new URL(note.file, changes));
    if (component === 'layout') execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-layout.mjs', root))], { stdio: 'inherit' });
    return { version, markdown: changelog.map(item => `- ${item}`).join('\n') + '\n' };
}

// Layout versions, their changelog headings and in-game entries belong to the release workflow.
export function guard(base) {
    const mergeBase = git(['merge-base', base, 'HEAD']).trim();
    const at = path => git(['show', `${mergeBase}:${path}`]);
    // "Unreleased" is not a version, so adding or removing that heading stays allowed.
    const layoutHeadings = text => (text.split('## Tampermonkey installer')[0].match(/^### .+$/gm) ?? [])
        .filter(heading => heading !== '### Unreleased').join('\n');
    const checks = [
        ['src/layout/01-core.js', text => text.match(layoutVersionLine)?.[1]],
        ['src/layout/05-release-notes.js', text => (text.match(/^ {12}version: .+$/gm) ?? []).join('\n')],
        ['CHANGELOG.md', layoutHeadings],
        ['README.md', text => (text.match(/^### Layout .+$/gm) ?? []).join('\n')],
    ];
    const changed = checks.filter(([path, pick]) => pick(at(path)) !== pick(read(path))).map(([path]) => path);
    if (changed.length) {
        throw new Error(`Layout versions are assigned by the release workflow, but this branch changes them in ${changed.join(', ')}. ` +
            'Revert those lines and describe the change in changes/ instead (changes/README.md).');
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [command, ...rest] = process.argv.slice(2);
    const notesAt = rest.indexOf('--notes');
    const notesFile = notesAt >= 0 ? rest.splice(notesAt, 2)[1] : null;
    try {
        if (command === 'check') {
            const notes = readNotes();
            console.log(`${notes.length} release note(s) in changes/ are valid.`);
        } else if (command === 'guard' && rest.length === 1) {
            guard(rest[0]);
            console.log('No hand-made layout version changes.');
        } else if (components.includes(command) && rest.length <= 1) {
            const { version, markdown } = release(command, rest[0] ?? 'auto');
            if (notesFile) writeFileSync(notesFile, markdown, 'utf8');
            console.log(`Prepared ${command} ${version}.`);
            if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`, { flag: 'a' });
        } else {
            console.error('Usage: node scripts/release.mjs check | guard BASE_REF | layout|installer [auto|patch|minor|major] [--notes FILE]');
            process.exit(2);
        }
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}
