// Backup and restore in the LSSR window (#172): one file per edition with the layout, the own layouts and the window
// positions, and the settings: the skin (#157), the language (#161) and each feature's switch and own settings (#160).
// v2 reads only its own files, never v1's (#165).
import { featureKey, featureOn } from '../../core/modules.js';
import { use } from '../../core/services.js';
import { editionOf } from '../../core/storage.js';
import { languageKey, languages } from '../../core/words.js';
import { readPlaces } from '../windows/geometry.js';
import { chatHintKey, chatHintOf } from '../desktop/hints.js';
import { skinKey } from '../skins/index.js';
import { skinOf } from '../skins/tokens.js';
import { placesKey } from '../windows/handles.js';

export const backupFormat = 'lss-redesign-v2';
export const backupVersion = 1;

/** The stored language choice: a language with a locale file, else `auto` (the game's). @param {unknown} value */
const languageChoiceOf = value => (typeof value === 'string' && languages().some(({ code }) => code === value) ? value : 'auto');

/**
 * Each feature's switch and the values of its backup keys that are stored.
 * @param {ReadonlyArray<import('../../core/modules.js').Module>} features
 * @param {import('../../core/storage.js').Store} store
 */
function exportFeatures(features, store) {
    return Object.fromEntries(features.map(module => {
        const values = {};
        for (const [key, valid] of Object.entries(module.backup ?? {})) {
            const value = store.get(key);
            if (value !== undefined) values[key] = valid(value);
        }
        return [module.id, { on: featureOn(store, module.id), values }];
    }));
}

/**
 * Restores the features this release has. Unknown features and keys a feature does not list are left out, and every
 * value passes the feature's own check.
 * @param {ReadonlyArray<import('../../core/modules.js').Module>} features
 * @param {import('../../core/storage.js').Store} store
 * @param {unknown} saved
 */
function importFeatures(features, store, saved) {
    if (!saved || typeof saved !== 'object') return;
    for (const module of features) {
        const entry = Object.hasOwn(saved, module.id) ? saved[module.id] : undefined;
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        // A malformed entry never switches a feature off: the switch changes only with a stated on or off.
        if (typeof entry.on === 'boolean') store.set(featureKey(module.id), entry.on);
        const values = entry.values && typeof entry.values === 'object' && !Array.isArray(entry.values) ? entry.values : {};
        for (const [key, valid] of Object.entries(module.backup ?? {})) {
            if (Object.hasOwn(values, key)) store.set(key, valid(values[key]));
        }
    }
}

/**
 * Reads a backup file's text. Only a v2 file of this edition and a version this release knows is accepted.
 * @param {string} text
 * @param {string} edition
 * @returns {{ error: 'broken' | 'v1' } | { error: 'edition', edition: string } | { data: { layout: unknown, presets: unknown, windows: unknown, settings: unknown } }}
 */
export function readBackup(text, edition) {
    let file;
    try {
        file = JSON.parse(text);
    } catch {
        return { error: 'broken' };
    }
    if (!file || typeof file !== 'object') return { error: 'broken' };
    if (file.format === 'lss-redesign-settings') return { error: 'v1' };
    if (file.format !== backupFormat || file.version !== backupVersion) return { error: 'broken' };
    if (file.edition !== edition) return { error: 'edition', edition: String(file.edition ?? '?').slice(0, 64) };
    return { data: { layout: file.layout, presets: file.presets, windows: file.windows, settings: file.settings } };
}

/**
 * @param {Document} doc
 * @param {HTMLElement} container
 * @param {(key: string, values?: Record<string, string | number>) => string} t
 * @param {import('../../core/storage.js').Store} store
 * @param {() => void} [restored] Lets the window's other tabs show the restored values.
 */
export function fillBackup(doc, container, t, store, restored = () => {}) {
    const make = (tag, properties = {}) => Object.assign(doc.createElement(tag), properties);
    const edition = editionOf(location.hostname);
    /** @type {import('../desktop/index.js').DesktopService | null} */
    let desktop = null;
    use('desktop', service => { desktop = /** @type {import('../desktop/index.js').DesktopService} */ (service); });
    /** @type {import('../skins/index.js').SkinService | null} */
    let skins = null;
    use('skins', service => { skins = /** @type {import('../skins/index.js').SkinService} */ (service); });
    /** @type {ReadonlyArray<import('../../core/modules.js').Module>} */
    let features = [];
    use('features', service => { features = /** @type {ReadonlyArray<import('../../core/modules.js').Module>} */ (service); });

    const status = make('p', { className: 'lssr-status' });
    status.setAttribute('role', 'status');

    const download = make('button', { type: 'button', className: 'btn btn-default btn-sm', textContent: t('export') });
    download.addEventListener('click', () => {
        const file = {
            format: backupFormat,
            version: backupVersion,
            edition,
            exported: new Date().toISOString(),
            settings: {
                skin: skinOf(store.get(skinKey)),
                chatHint: chatHintOf(store.get(chatHintKey)),
                language: languageChoiceOf(store.get(languageKey)),
                features: exportFeatures(features, store),
            },
            ...(desktop?.exportData() ?? {}),
            windows: { version: 1, places: readPlaces(store.get(placesKey)) },
        };
        const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }));
        const link = make('a', { href: url, download: `lss-redesign-v2-${edition}-${file.exported.slice(0, 10)}.json` });
        doc.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 0);
    });

    const input = make('input', { type: 'file', id: 'lssr-backup-file', accept: '.json,application/json' });
    const label = make('label', { htmlFor: 'lssr-backup-file', textContent: t('importFile') });
    const details = make('div', { className: 'lssr-backup-details', hidden: true });
    const summary = make('p');
    const windows = make('input', { type: 'checkbox', checked: true, id: 'lssr-backup-windows' });
    const windowsLabel = make('label', { htmlFor: 'lssr-backup-windows', textContent: t('importWindows') });
    const restore = make('button', { type: 'button', className: 'btn btn-primary btn-sm', textContent: t('importButton') });
    const check = make('div', { className: 'lssr-check' });
    check.append(windows, windowsLabel);
    details.append(summary, make('p', { className: 'lssr-hint', textContent: t('importHint') }), check, restore);

    /** @type {{ layout: unknown, presets: unknown, windows: unknown, settings: unknown } | null} */
    let pending = null;
    input.addEventListener('change', async () => {
        pending = null;
        details.hidden = true;
        status.textContent = '';
        const file = input.files?.[0];
        if (!file) return;
        const result = readBackup(await file.text(), edition);
        if ('error' in result) {
            status.textContent = result.error === 'v1' ? t('importV1')
                : result.error === 'edition' ? t('importEdition', { edition: result.edition }) : t('importBroken');
            return;
        }
        pending = result.data;
        const presets = /** @type {{ presets?: unknown }} */ (pending.presets ?? {}).presets;
        summary.textContent = t('importSummary', {
            count: Array.isArray(presets) ? presets.length : 0,
            windows: Object.keys(readPlaces(pending.windows)).length,
        });
        details.hidden = false;
    });
    restore.addEventListener('click', () => {
        if (!pending) return;
        desktop?.importData({ layout: pending.layout, presets: pending.presets });
        const { skin, chatHint, language, features: saved } =
            /** @type {{ skin?: unknown, chatHint?: unknown, language?: unknown, features?: unknown }} */ (pending.settings ?? {});
        if (chatHint !== undefined) store.set(chatHintKey, chatHintOf(chatHint));
        if (language !== undefined) store.set(languageKey, languageChoiceOf(language));
        importFeatures(features, store, saved);
        if (skin !== undefined) skins?.choose(skinOf(skin));
        if (windows.checked) store.set(placesKey, { version: 1, places: readPlaces(pending.windows) });
        restored();
        pending = null;
        details.hidden = true;
        input.value = '';
        status.textContent = t('importDone');
        input.focus();
    });

    container.append(
        make('h3', { textContent: t('exportTitle') }), make('p', { className: 'lssr-hint', textContent: t('exportHint') }), download,
        make('h3', { textContent: t('importTitle'), className: 'lssr-section' }), label, input, details, status,
    );
}
