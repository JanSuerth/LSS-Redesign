// Every in-game text of v2 (#161). The texts live in one file per language in locales/; English is the source, and
// the build bundles the parsed files. A text follows the game's page language and falls back to English per key.
/// <reference path="./locales.d.ts" />
import locales from 'lssr:locales';
import { storeFor } from './storage.ts';

/** Storage key of the player's language for this game edition (#161): a language code, or `auto` for the game's. */
export const languageKey = 'language';

/** The languages with a locale file, each with its own name, English first. */
export function languages() {
    return Object.keys(locales).sort((a, b) => (a === 'en' ? -1 : b === 'en' ? 1 : a.localeCompare(b)))
        .map(code => ({ code, name: String(lookup(locales[code], 'language.name') ?? code) }));
}

/** The stored choice as each page read it first: a new choice applies from the next load, to every text alike. */
const chosenOnLoad = new WeakMap<Document, unknown>();

/**
 * The language of the texts: the player's choice for this edition, else the game's (the first subtag of the page's
 * `lang`). The choice is read once per page, so texts drawn later (a menu, a drag) match those drawn at the start.
 */
export function languageOf(doc: Document): string {
    if (!chosenOnLoad.has(doc)) chosenOnLoad.set(doc, storeFor(doc.location?.hostname ?? location.hostname).get(languageKey));
    const chosen = chosenOnLoad.get(doc);
    if (typeof chosen === 'string' && chosen !== 'auto' && Object.hasOwn(locales, chosen)) return chosen;
    return doc.documentElement.lang.toLowerCase().split(/[-_]/u)[0];
}

/** Reads a dotted key such as `preset.native`. */
const lookup = (tree: unknown, path: string): unknown => path.split('.').reduce<unknown>((node, part) => (
    node && typeof node === 'object' && Object.hasOwn(node, part)
        ? (node as Record<string, unknown>)[part] : undefined), tree);

type Text = (key: string, values?: Record<string, string | number>) => string;

interface Words<Lists> {
    text: Text;
    list<Key extends keyof Lists & string>(key: Key): Lists[Key];
}

interface SimLists {
    radio: readonly [requests: string, messages: string];
    totals: readonly (readonly [singular: string, plural: string])[];
}

/** The texts of one part (a top-level key of the locale files) in the game's language. */
export function wordsFor(doc: Document, part: 'sim'): Text & Words<SimLists>;
export function wordsFor(doc: Document, part: string): Text & Words<Record<string, readonly unknown[]>>;
export function wordsFor(doc: Document, part: string): Text & Words<Record<string, readonly unknown[]>> {
    const chosen = locales[languageOf(doc)]?.[part];
    const english = locales.en[part];
    const pick = (key: string) => lookup(chosen, key) ?? lookup(english, key);
    const text: Text = (key, values = {}) => String(pick(key) ?? key)
        .replace(/\{(\w+)\}/gu, (whole, name) => String(values[name] ?? whole));
    return Object.assign(text, { text, list: (key: string) => (pick(key) ?? []) as readonly unknown[] });
}
