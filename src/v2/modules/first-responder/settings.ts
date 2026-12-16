// The First Responder settings in the LSSR window's Features tab, per game edition: the dispatch mode, the hotkey and
// the vehicle types (#120, #121), with a filter field over the type list (#123). The types load on the first opening
// of their list, from the player's own fleet (/api/vehicles) named by the LSS-Manager catalog of the edition.
import type { FeatureContext } from '../../core/modules.ts';
import { editionOf } from '../../core/storage.ts';
import { languageOf, wordsFor } from '../../core/words.ts';

export const modeKey = 'firstResponder.mode';
export const hotkeyKey = 'firstResponder.hotkey';
export const typesKey = 'firstResponder.types';

export const modeOf = (value: unknown) => (value === 'alarm' ? 'alarm' : 'alarmNext');
// Keep the game's navigation, dispatch, share and load keys free, including in older backups.
const shortcuts = [...'abcdefghijklmnopqrstuvwxyz0123456789'].filter(key => !'adxsewn'.includes(key));
export const hotkeyOf = (value: unknown) => (typeof value === 'string' && shortcuts.includes(value) ? value : '');
export const typesOf = (value: unknown) => new Set(Array.isArray(value) ? value.filter(
    (id: unknown): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id >= 0) : []);

// LSS-Manager names the vehicle types of these editions (#120). /api/vehicles names only the player's own vehicle
// classes; the other editions show numbered types.
const catalogLocales: Record<string, string> = {
    'www.operacni-stredisko.cz': 'cs_CZ', 'www.leitstellenspiel.de': 'de_DE',
    'www.missionchief-australia.com': 'en_AU', 'www.missionchief.co.uk': 'en_GB', 'www.missionchief.com': 'en_US',
    'www.centro-de-mando.es': 'es_ES', 'www.hatakeskuspeli.com': 'fi_FI', 'www.operateur112.fr': 'fr_FR',
    'www.operatore112.it': 'it_IT', 'www.nodsentralspillet.com': 'nb_NO', 'www.meldkamerspel.com': 'nl_NL',
    'www.operatorratunkowy.pl': 'pl_PL', 'www.jogo-operador112.com': 'pt_PT', 'www.larmcentralen-spelet.se': 'sv_SE',
};

async function catalogOf(hostname: string) {
    const locale = catalogLocales[editionOf(hostname)];
    if (!locale) return undefined;
    try {
        const response = await fetch(`https://api.lss-manager.de/${locale}/vehicles`, {
            mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
            signal: AbortSignal.timeout(10000),
        });
        const catalog: unknown = response.ok ? await response.json() : undefined;
        return catalog && typeof catalog === 'object' && !Array.isArray(catalog) ? catalog as Record<string, { caption?: unknown } | null> : undefined;
    } catch {
        return undefined;
    }
}

/** Case and diacritics do not count when filtering, as in the sorting. */
const folded = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

export function createSettings({ document: doc, store }: FeatureContext): HTMLElement {
    const t = wordsFor(doc, 'firstResponder');
    const make = <Tag extends keyof HTMLElementTagNameMap>(
        tag: Tag, properties: Partial<NoInfer<HTMLElementTagNameMap[Tag]>> = {},
    ): HTMLElementTagNameMap[Tag] => Object.assign(doc.createElement(tag), properties);
    const box = make('div', { className: 'lssr-first-responder-settings' });

    /** A labelled select whose value is stored at once. */
    const select = (key: string, title: string, values: readonly string[], selected: string, name: (value: string) => string) => {
        const id = `lssr-${key.replace('.', '-')}`;
        const label = make('label', { className: 'lssr-field', htmlFor: id, textContent: title });
        const field = make('select', { id });
        for (const value of values) field.append(make('option', { value, textContent: name(value) }));
        field.value = selected;
        field.addEventListener('change', () => store.set(key, field.value));
        const row = make('div', { className: 'lssr-field-row' });
        row.append(label, field);
        box.append(row);
    };
    select(modeKey, t('mode'), ['alarm', 'alarmNext'], modeOf(store.get(modeKey)), value => t(value));
    select(hotkeyKey, t('hotkey'), ['', ...shortcuts], hotkeyOf(store.get(hotkeyKey)),
        value => (value ? value.toUpperCase() : t('hotkeyOff')));

    const types = make('details', { className: 'lssr-first-responder-types' });
    const summary = make('summary');
    const title = make('span', { textContent: t('types') });
    const count = make('span', { className: 'lssr-first-responder-count' });
    summary.append(title, count);
    const status = make('p', { className: 'lssr-status' });
    status.setAttribute('role', 'status');
    const retry = make('button', { type: 'button', className: 'btn btn-default btn-sm', textContent: t('retry'), hidden: true });
    const filterRow = make('div', { className: 'lssr-field-row', hidden: true });
    const filter = make('input', { type: 'search', id: 'lssr-first-responder-filter', autocomplete: 'off', spellcheck: false });
    filterRow.append(make('label', { className: 'lssr-field', htmlFor: filter.id, textContent: t('filter') }), filter);
    const filterStatus = make('p', { className: 'lssr-hint' });
    filterStatus.setAttribute('role', 'status');
    filterStatus.setAttribute('aria-atomic', 'true');
    const list = make('div', { className: 'lssr-first-responder-list' });
    types.append(summary, status, retry, filterRow, list, filterStatus);
    box.append(types);

    const renderCount = () => {
        const size = typesOf(store.get(typesKey)).size;
        count.textContent = size ? ` · ${t('selected', { count: size })}` : '';
    };
    renderCount();

    let state: 'idle' | 'loading' | 'ready' | 'empty' | 'error' = 'idle';
    let namesMissing = false;
    const renderStatus = () => {
        status.textContent = state === 'idle' || state === 'ready' && !namesMissing ? ''
            : t(state === 'ready' ? 'namesMissing' : state);
    };

    let rows: { label: HTMLLabelElement; name: string }[] = [];
    let announce = 0;
    const applyFilter = () => {
        const wanted = folded(filter.value.trim());
        let shown = 0;
        for (const row of rows) {
            row.label.hidden = Boolean(wanted) && !row.name.includes(wanted);
            if (!row.label.hidden) shown++;
        }
        // The result is announced once typing pauses, not on every keystroke.
        clearTimeout(announce);
        const text = !wanted ? '' : shown ? t('filterShown', { shown, total: rows.length })
            : t('filterNone', { filter: filter.value.trim() });
        announce = setTimeout(() => { filterStatus.textContent = text; }, wanted ? 400 : 0);
    };
    filter.addEventListener('input', applyFilter);

    async function load() {
        state = 'loading';
        namesMissing = false;
        retry.hidden = true;
        filterRow.hidden = true;
        list.replaceChildren();
        rows = [];
        renderStatus();
        try {
            const [response, catalog] = await Promise.all([
                fetch('/api/vehicles', { mode: 'same-origin', redirect: 'error' }),
                catalogOf(doc.location?.hostname ?? location.hostname),
            ]);
            if (!response.ok) throw new Error();
            const fleet: unknown = await response.json();
            if (!Array.isArray(fleet)) throw new Error();
            // vehicle_type_caption is the player's own vehicle class, not the type name, and mostly null (#120).
            const captions = new Map<number, string>();
            for (const vehicle of fleet) {
                const id = (vehicle as { vehicle_type?: unknown } | null)?.vehicle_type;
                if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 0 || captions.has(id)) continue;
                const caption = catalog && Object.hasOwn(catalog, id) ? catalog[id]?.caption : undefined;
                captions.set(id, typeof caption === 'string' && caption.trim() ? caption.trim() : '');
            }
            if (fleet.length && !captions.size) throw new Error();
            namesMissing = [...captions.values()].some(caption => !caption);
            for (const [id, caption] of captions) {
                if (!caption) captions.set(id, t('typeNumber', { id }));
            }
            const byName = new Intl.Collator(languageOf(doc), { numeric: true, sensitivity: 'base' });
            const options = [...captions].sort((a, b) => byName.compare(a[1], b[1]));
            const selected = typesOf(store.get(typesKey));
            rows = options.map(([id, caption]) => {
                const label = make('label');
                const input = make('input', { type: 'checkbox', checked: selected.has(id) });
                // A hidden type keeps its choice; the filter only narrows what is shown (#123).
                input.addEventListener('change', () => {
                    const choices = typesOf(store.get(typesKey));
                    if (input.checked) choices.add(id);
                    else choices.delete(id);
                    store.set(typesKey, [...choices]);
                    renderCount();
                });
                label.append(input, caption);
                list.append(label);
                return { label, name: folded(caption) };
            });
            state = options.length ? 'ready' : 'empty';
            filterRow.hidden = !options.length;
            applyFilter();
        } catch {
            state = 'error';
            retry.hidden = false;
        }
        renderStatus();
    }

    types.addEventListener('toggle', () => {
        if (types.open && state === 'idle') void load();
    });
    retry.addEventListener('click', () => {
        summary.focus({ preventScroll: true });
        void load();
    });
    store.watch(typesKey, renderCount);
    return box;
}
