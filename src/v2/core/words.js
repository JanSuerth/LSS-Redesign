// Every in-game text of v2 (#161). The texts live in one file per language in locales/; English is the source, and
// the build bundles the parsed files. A text follows the game's page language and falls back to English per key.
/// <reference path="./locales.d.ts" />
import locales from 'lssr:locales';

/**
 * The game's language: the first subtag of the page's `lang`.
 * @param {Document} doc
 */
export function languageOf(doc) {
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
