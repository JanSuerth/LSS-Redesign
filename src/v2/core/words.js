// Every in-game text of v2 (#161). The texts live in one file per language in locales/; English is the source, and
// the build bundles the parsed files. A text follows the game's page language and falls back to English per key.
/// <reference path="./locales.d.ts" />
import locales from 'lssr:locales';
import { storeFor } from './storage.js';

/** Storage key of the player's language for this game edition (#161): a language code, or `auto` for the game's. */
export const languageKey = 'language';

/** The languages with a locale file, each with its own name, English first. */
export function languages() {
    return Object.keys(locales).sort((a, b) => (a === 'en' ? -1 : b === 'en' ? 1 : a.localeCompare(b)))
        .map(code => ({ code, name: String(lookup(locales[code], 'language.name') ?? code) }));
}

/** The stored choice as each page read it first: a new choice applies from the next load, to every text alike. */
const chosenOnLoad = new WeakMap();

/**
 * The language of the texts: the player's choice for this edition, else the game's (the first subtag of the page's
 * `lang`). The choice is read once per page, so texts drawn later (a menu, a drag) match those drawn at the start.
 * @param {Document} doc
 */
export function languageOf(doc) {
    if (!chosenOnLoad.has(doc)) chosenOnLoad.set(doc, storeFor(doc.location?.hostname ?? location.hostname).get(languageKey));
    const chosen = chosenOnLoad.get(doc);
    if (typeof chosen === 'string' && chosen !== 'auto' && Object.hasOwn(locales, chosen)) return chosen;
    return doc.documentElement.lang.toLowerCase().split(/[-_]/u)[0];
}

/** @param {unknown} tree @param {string} path A dotted key such as `preset.native`. */
const lookup = (tree, path) => path.split('.').reduce((node, part) => (
    node && typeof node === 'object' && Object.hasOwn(node, part) ? node[part] : undefined), tree);

/**
 * @typedef {object} Words
 * @property {(key: string, values?: Record<string, string | number>) => string} text A text with its `{placeholders}` filled.
 * @property {(key: string) => any[]} list A list of texts, such as names in order.
 */

/**
 * The texts of one part (a top-level key of the locale files) in the game's language.
 * @param {Document} doc
 * @param {string} part
 * @returns {Words['text'] & Words}
 */
export function wordsFor(doc, part) {
    const chosen = locales[languageOf(doc)]?.[part];
    const english = locales.en[part];
    const pick = key => lookup(chosen, key) ?? lookup(english, key);
    /** @type {Words['text']} */
    const text = (key, values = {}) => String(pick(key) ?? key)
        .replace(/\{(\w+)\}/gu, (whole, name) => String(values[name] ?? whole));
    return Object.assign(text, { text, list: key => /** @type {any[]} */ (pick(key) ?? []) });
}
