// Backup and restore in the LSSR window (#172): one file per edition with the layout, the own layouts and the window
// positions, and the settings: the skin (#157), the language (#161) and each feature's switch and own settings (#160).
// v2 reads only its own files, never v1's (#165).
import { normalizePresets, presetsKey } from '../mission-window/presets.ts';
import { libraryKey, validLibrary } from '../mission-window/replies.ts';
import { originalKey } from '../mission-window/settings.ts';
import { featureKey, featureOn, type Module } from '../../core/modules.ts';
import { use } from '../../core/services.ts';
import { editionOf, type Store } from '../../core/storage.ts';
import { languageKey, languages, type wordsFor } from '../../core/words.ts';
import { readPlaces } from '../windows/geometry.ts';
import { applyCompact, applyMissionStatus, compactKey, missionStatusKey, missionStatusOf } from '../sim/list.ts';
import { panelIds, sanitize } from '../desktop/layout.ts';
import { readPresets } from '../desktop/presets.ts';
import { chatHintKey, chatHintOf } from '../desktop/hints.ts';
import { skinKey } from '../skins/index.ts';
import { skinOf } from '../skins/tokens.ts';
import { placesKey } from '../windows/handles.ts';
import type { DesktopService } from '../desktop/index.ts';
import type { SkinService } from '../skins/index.ts';

type Text = ReturnType<typeof wordsFor>['text'];

interface BackupData {
    layout: unknown;
    presets: unknown;
    windows: unknown;
    settings: unknown;
}

type BackupResult =
    | { error: 'broken' | 'v1' }
    | { error: 'edition'; edition: string }
    | { data: BackupData };

export const backupFormat = 'lss-redesign-v2';
export const backupVersion = 1;

/** The stored language choice: a language with a locale file, else `auto` (the game's). */
const languageChoiceOf = (value: unknown) => (typeof value === 'string' && languages().some(({ code }) => code === value) ? value : 'auto');

/**
 * Include effective defaults so restoring a fresh export also undoes later changes.
 */
function exportFeatures(features: readonly Module[], store: Store) {
    return Object.fromEntries(features.map(module => {
        const values: Record<string, unknown> = {};
        for (const [key, valid] of Object.entries(module.backup ?? {})) {
            values[key] = valid(store.get(key));
        }
        return [module.id, { on: featureOn(store, module.id), values }];
    }));
}

/**
 * Restores the features this release has. Unknown features and keys a feature does not list are left out, and every
 * value passes the feature's own check.
 */
function importFeatures(features: readonly Module[], store: Store, saved: unknown) {
    if (!saved || typeof saved !== 'object') return;
    for (const module of features) {
        const candidate = Object.hasOwn(saved, module.id) ? (saved as Record<string, unknown>)[module.id] : undefined;
        if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) continue;
        const entry = candidate as Record<string, unknown>;
        // A malformed entry never switches a feature off: the switch changes only with a stated on or off.
        if (typeof entry.on === 'boolean') store.set(featureKey(module.id), entry.on);
        const values = entry.values && typeof entry.values === 'object' && !Array.isArray(entry.values) ? entry.values : {};
        for (const [key, valid] of Object.entries(module.backup ?? {})) {
            if (Object.hasOwn(values, key)) store.set(key, valid((values as Record<string, unknown>)[key]));
        }
    }
}

/**
 * Reads a backup file's text. Only a v2 file of this edition and a version this release knows is accepted.
 */
export function readBackup(text: string, edition: string): BackupResult {
    let parsed: unknown;
    try {
        parsed = JSON.parse(text);
    } catch {
        return { error: 'broken' };
    }
    if (!parsed || typeof parsed !== 'object') return { error: 'broken' };
    const file = parsed as Record<string, unknown>;
    if (file.format === 'lss-redesign-settings') return { error: 'v1' };
    if (file.format !== backupFormat || file.version !== backupVersion) return { error: 'broken' };
    if (typeof file.edition !== 'string') return { error: 'broken' };
    if (file.edition !== edition) return { error: 'edition', edition: file.edition.slice(0, 64) };
    // Restoring replaces these collections. Missing sections must never act like an intentional reset.
    const record = (value: unknown): value is Record<string, unknown> =>
        !!value && typeof value === 'object' && !Array.isArray(value);
    const { layout, presets, windows, settings } = file;
    const known = new Set(panelIds);
    if (!record(layout) || layout.version !== 1 || (layout.tree !== null && !sanitize(layout.tree, known))
        || !record(presets) || presets.version !== 1 || !Array.isArray(presets.presets)
        || readPresets(presets, known).length !== presets.presets.length
        || !record(windows) || windows.version !== 1 || !record(windows.places)
        || Object.keys(readPlaces(windows)).length !== Object.keys(windows.places).length
        || !record(settings)) return { error: 'broken' };
    const replies = record(settings.features) ? settings.features.replyTemplates : undefined;
    const values = record(replies) ? replies.values : undefined;
    if (record(values) && Object.hasOwn(values, libraryKey) && !validLibrary(values[libraryKey])) return { error: 'broken' };
    // Older backups predate mission layouts and leave the current ones alone.
    const mission = settings.missionLayouts;
    if (mission !== undefined && (!record(mission) || mission.version !== 1 || !Array.isArray(mission.personal)
        || normalizePresets(mission).personal.length !== mission.personal.length)) return { error: 'broken' };
    return { data: { layout, presets, windows, settings } };
}

/** Calls restored so the window's other tabs can show restored values. */
export function fillBackup(doc: Document, container: HTMLElement, t: Text, store: Store, restored: () => void = () => {}) {
    const make = <K extends keyof HTMLElementTagNameMap>(tag: K, properties: Partial<NoInfer<HTMLElementTagNameMap[K]>> = {}): HTMLElementTagNameMap[K] =>
        Object.assign(doc.createElement(tag), properties);
    const edition = editionOf(location.hostname);
    let desktop: DesktopService | null = null;
    use('desktop', service => { desktop = service; });
    let skins: SkinService | null = null;
    use('skins', service => { skins = service; });
    let features: readonly Module[] = [];
    use('features', service => { features = service; });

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
                missionOriginal: store.get(originalKey) === true,
                missionLayouts: normalizePresets(store.get(presetsKey)),
                missionStatus: missionStatusOf(store.get(missionStatusKey)),
                compactMissions: store.get(compactKey) === true,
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

    let pending: BackupData | null = null;
    input.addEventListener('change', async () => {
        pending = null;
        details.hidden = true;
        status.textContent = '';
        const file = input.files?.[0];
        if (!file) return;
        const text = await file.text().catch(() => '');
        if (input.files?.[0] !== file) return;
        const result = readBackup(text, edition);
        if ('error' in result) {
            status.textContent = result.error === 'v1' ? t('importV1')
                : result.error === 'edition' ? t('importEdition', { edition: result.edition }) : t('importBroken');
            return;
        }
        pending = result.data;
        const presets = ((pending.presets ?? {}) as { presets?: unknown }).presets;
        summary.textContent = t('importSummary', {
            count: Array.isArray(presets) ? presets.length : 0,
            windows: Object.keys(readPlaces(pending.windows)).length,
        });
        details.hidden = false;
    });
    restore.addEventListener('click', () => {
        if (!pending) return;
        desktop?.importData({ layout: pending.layout, presets: pending.presets });
        const { skin, missionOriginal, missionLayouts, compactMissions, missionStatus, chatHint, language, features: saved } =
            (pending.settings ?? {}) as Record<string, unknown>;
        if (typeof missionOriginal === 'boolean') store.set(originalKey, missionOriginal);
        if (missionLayouts !== undefined) store.set(presetsKey, normalizePresets(missionLayouts));
        if (missionStatus !== undefined) {
            store.set(missionStatusKey, missionStatusOf(missionStatus));
            applyMissionStatus(doc, missionStatus);
        }
        if (typeof compactMissions === 'boolean') {
            store.set(compactKey, compactMissions);
            applyCompact(doc, compactMissions);
        }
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
