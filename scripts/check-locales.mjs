// Checks the locale files (locales/*.yml, #161) against English, the source:
//   node scripts/check-locales.mjs [folder]   reports every problem with file and line, exits 1 on any
// A problem is a YAML error, a file without groups (empty or only comments), a key missing from or extra to English,
// a text where English has a list (or the other way round), an empty text, or {placeholders} that differ from English. scripts/build-v2.mjs bundles the files through readLocales().
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LineCounter, parseDocument } from 'yaml';

const root = fileURLToPath(new URL('../', import.meta.url));
export const localesFolder = join(root, 'locales');
const source = 'en';

/** @param {string} text */
const placeholdersOf = text => [...text.matchAll(/\{(\w+)\}/gu)].map(match => match[1]).sort();
const kindOf = value => (Array.isArray(value) ? 'list' : value && typeof value === 'object' ? 'group' : typeof value === 'string' ? 'text' : 'other');

/**
 * Parses one file and reports its YAML errors with their lines.
 * @param {string} file
 */
function parseFile(file) {
    const lineCounter = new LineCounter();
    const document = parseDocument(readFileSync(file, 'utf8'), { lineCounter, uniqueKeys: true, prettyErrors: true });
    const name = relative(root, file).startsWith('..') ? file : relative(root, file);
    const lineOf = node => (node?.range ? lineCounter.linePos(node.range[0]).line : 1);
    const problems = document.errors.map(error => `${name}:${error.linePos?.[0]?.line ?? 1}: ${error.message.split('\n')[0].replace(/ at line \d+, column \d+:?$/u, '')}`);
    return { name, document, lineOf, data: problems.length ? null : document.toJS(), problems };
}

/**
 * Reads and checks every locale file in a folder.
 * @param {string} [folder]
 * @returns {{ locales: Record<string, any>, problems: string[] }}
 */
export function checkLocales(folder = localesFolder) {
    const files = readdirSync(folder).filter(file => file.endsWith('.yml') || file.endsWith('.yaml')).sort();
    const problems = [];
    /** @type {Record<string, ReturnType<typeof parseFile>>} */
    const parsed = {};
    for (const file of files) {
        const language = basename(file).replace(/\.ya?ml$/u, '');
        const result = parseFile(join(folder, file));
        if (!/^[a-z]{2,3}$/u.test(language)) problems.push(`${result.name}:1: The file name must be a language code such as de.yml.`);
        problems.push(...result.problems);
        parsed[language] = result;
    }
    const english = parsed[source];
    if (!english) return { locales: {}, problems: [...problems, `${relative(root, folder)}/${source}.yml: The English source file is missing.`] };

    for (const [language, file] of Object.entries(parsed)) {
        // A file with a YAML error is already reported; an empty one would ship without a single text.
        if (file.problems.length) continue;
        if (!file.data || typeof file.data !== 'object' || Array.isArray(file.data) || !Object.keys(file.data).length) {
            problems.push(`${file.name}:1: The file must hold groups of keys like ${source}.yml.`);
            continue;
        }
        if (!english.data || english.problems.length) continue;
        const compare = (theirs, ours, path) => {
            const at = path.join('.');
            const line = () => file.lineOf(file.document.getIn(path, true) ?? file.document.getIn(path.slice(0, -1), true));
            if (theirs === undefined) {
                problems.push(`${file.name}:${line()}: Missing key "${at}".`);
                return;
            }
            const kind = kindOf(ours);
            if (kindOf(theirs) !== kind) {
                problems.push(`${file.name}:${line()}: "${at}" must be a ${kind}, as in ${source}.yml.`);
                return;
            }
            if (kind === 'text') {
                if (!theirs.trim()) problems.push(`${file.name}:${line()}: "${at}" must not be empty.`);
                const expected = placeholdersOf(ours).join(', ');
                const found = placeholdersOf(theirs).join(', ');
                if (language !== source && expected !== found) {
                    problems.push(`${file.name}:${line()}: "${at}" must use the placeholders {${expected}} like ${source}.yml, found {${found}}.`);
                }
                return;
            }
            if (kind === 'list') {
                if (theirs.length !== ours.length) problems.push(`${file.name}:${line()}: "${at}" must have ${ours.length} items, as in ${source}.yml.`);
                ours.forEach((item, index) => index < theirs.length && compare(theirs[index], item, [...path, index]));
                return;
            }
            for (const key of Object.keys(ours)) compare(Object.hasOwn(theirs, key) ? theirs[key] : undefined, ours[key], [...path, key]);
            for (const key of Object.keys(theirs)) {
                if (!Object.hasOwn(ours, key)) problems.push(`${file.name}:${file.lineOf(file.document.getIn([...path, key], true))}: Extra key "${[...path, key].join('.')}" is not in ${source}.yml.`);
            }
        };
        compare(file.data, english.data, []);
    }
    const locales = Object.fromEntries(Object.entries(parsed).map(([language, file]) => [language, file.data ?? {}]));
    return { locales, problems };
}

/**
 * The parsed locale files for the bundle. Throws on any problem, so a broken file never ships.
 * @param {string} [folder]
 */
export function readLocales(folder = localesFolder) {
    const { locales, problems } = checkLocales(folder);
    if (problems.length) throw new Error(`Locale files have problems:\n${problems.join('\n')}`);
    return locales;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const folder = process.argv[2] ? resolve(process.argv[2]) : localesFolder;
    const { locales, problems } = checkLocales(folder);
    if (problems.length) {
        console.error(problems.join('\n'));
        console.error(`${problems.length} problem${problems.length === 1 ? '' : 's'} in the locale files.`);
        process.exit(1);
    }
    console.log(`Locale files checked: ${Object.keys(locales).join(', ')}.`);
}
