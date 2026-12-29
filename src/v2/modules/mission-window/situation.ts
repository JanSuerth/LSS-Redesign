import { languageOf } from '../../core/words.ts';
import { readSituation, supplySelector } from '../sim/model.ts';
import { titleCase } from './editor-fields.ts';
import type { Text } from './types.ts';

type Situation = ReturnType<typeof readSituation>;

export const situationStyle = `
.mw-live[data-panel=situation] { font-size:13px; overflow-wrap:anywhere; }
.mw-sit-people { display:flex; flex-wrap:wrap; gap:4px; padding-block:4px; }
.mw-sit-people span { padding:2px 6px; background:var(--lssr-surface); border:1px solid var(--lssr-line); font-size:12px; }
.mw-sit-people [data-tone=miss], .mw-sit-short { color:var(--lssr-error-text); }
.mw-sit-resource { padding:6px 0; }
.mw-sit-line { display:flex; flex-wrap:wrap; align-items:baseline; gap:2px 8px; }
.mw-sit-line strong { margin-inline-start:auto; }
.mw-sit-line strong, .mw-sit-people b { font:600 12px/1.4 var(--mw-mono,monospace); }
.mw-sit-short { font-size:12px; }
.mw-sit-track { display:flex; height:7px; background:var(--lssr-surface-3); margin:4px 0; overflow:hidden; }
.mw-sit-track span { flex:none; background:var(--lssr-info); }
.mw-sit-track [data-part=driving] { background:repeating-linear-gradient(120deg,var(--lssr-info) 0 3px,transparent 3px 5px); }
.mw-sit-track [data-part=selected] { background:repeating-linear-gradient(60deg,var(--lssr-warning) 0 3px,transparent 3px 5px); }
.mw-sit-breakdown { display:flex; gap:2px 10px; flex-wrap:wrap; font-size:11.5px; font-variant-numeric:tabular-nums; color:var(--lssr-muted); }
`;

export function situationField(doc: Document, t: Text, key: string, data: Situation) {
    const rows: HTMLElement[] = [];
    if (key === 'personnel') {
        const people = doc.createElement('div');
        people.className = 'mw-sit-people';
        for (const { label, value, tone } of data.people) {
            if (!label && !value) continue;
            const chip = doc.createElement('span');
            chip.dataset.tone = tone;
            chip.append(label + ' ', Object.assign(doc.createElement('b'), { textContent: value }));
            people.append(chip);
        }
        if (people.childElementCount) rows.push(people);
        return rows;
    }
    const format = new Intl.NumberFormat(languageOf(doc) || 'en').format;
    for (const supply of data.supplies) {
        if (supply.kind !== key || (!supply.text && !supply.need && !supply.bars.length)) continue;
        const row = doc.createElement('div');
        row.className = 'mw-sit-resource';
        const line = doc.createElement('div');
        line.className = 'mw-sit-line';
        const known = supply.need && supply.bars.every(bar => bar.part === 'selected' || Number.isFinite(bar.amount));
        const amount = known ? format(supply.have) + ' / ' + format(supply.need!) : supply.text;
        line.append(t('editor.label' + titleCase(key)), Object.assign(doc.createElement('strong'), { textContent: amount }));
        if (supply.missing && known) line.append(Object.assign(doc.createElement('span'), {
            className: 'mw-sit-short', textContent: t('people.missing') + ' ' + format(supply.missing),
        }));
        row.append(line);
        const track = doc.createElement('div');
        track.className = 'mw-sit-track';
        track.setAttribute('aria-hidden', 'true');
        const legend = doc.createElement('div');
        legend.className = 'mw-sit-breakdown';
        for (const bar of supply.bars) {
            const segment = doc.createElement('span');
            segment.dataset.part = bar.part;
            segment.style.width = bar.width + '%';
            track.append(segment);
            const label = t('option.' + (bar.part === 'at' ? 'scene' : bar.part));
            legend.append(Object.assign(doc.createElement('span'), { textContent: label + ' ' + (Number.isFinite(bar.amount) ? format(bar.amount) : '–') }));
        }
        if (supply.need || track.childElementCount) row.append(track, legend);
        rows.push(row);
    }
    return rows;
}

export function mountSituation(body: HTMLElement, t: Text) {
    const doc = body.ownerDocument;
    const empty = body.querySelector<HTMLElement>('.mw-empty')!;
    const fields = [...body.querySelectorAll<HTMLElement>('[data-field]:not(.mw-suppressed)')];
    // Watch only the counters and their slots. Some missions gain a water requirement later.
    const slots = new Set(doc.querySelectorAll('#col_left, #mission_general_info'));
    let crew: HTMLElement | null;
    let holders: HTMLElement[];
    const observer = new MutationObserver(refresh);
    const replacements = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
            node.nodeType === 1 && (node as Element).matches('#amount_of_people, ' + supplySelector)))) bind();
    });
    function bind() {
        observer.disconnect();
        replacements.disconnect();
        crew = doc.getElementById('amount_of_people');
        holders = [...doc.querySelectorAll<HTMLElement>(supplySelector)];
        const sources = crew ? [crew, ...holders] : holders;
        for (const source of sources) {
            observer.observe(source, { childList: true, subtree: true, characterData: true,
                attributeFilter: ['class', 'style', 'hidden', 'data-water-has', 'data-need_water'] });
            if (source.parentElement) slots.add(source.parentElement);
        }
        for (const slot of slots) {
            if (slot.isConnected) replacements.observe(slot, { childList: true });
            else slots.delete(slot);
        }
        refresh();
    }
    function refresh() {
        const shown = (el: HTMLElement) => !el.hidden && el.style.display !== 'none' && !el.classList.contains('hidden');
        const data = readSituation(crew && shown(crew) ? crew : null, holders.filter(shown));
        let any = false;
        for (const field of fields) {
            const rows = situationField(doc, t, field.dataset.field!, data);
            field.replaceChildren(...rows);
            (field.parentElement?.matches('details') ? field.parentElement : field).hidden = !rows.length;
            any ||= !!rows.length;
        }
        empty.hidden = any;
    }
    bind();
    return () => { observer.disconnect(); replacements.disconnect(); };
}

export function sampleSituation(doc: Document, key: string, t: Text) {
    const people = t('editor.samplePersonnel', { n: 18 }).split(' · ').map(label => ({
        label: label.slice(0, label.lastIndexOf(' ')), value: label.split(' ').pop()!, tone: '',
    }));
    const supplies = [['water', 12000, 50, 30, 10], ['foam', 500, 100, 0, 0], ['pump', 4000, 40, 20, 0]] as const;
    return situationField(doc, t, key, { people, supplies: supplies.map(([kind, need, at, driving, selected]) => ({
        key: kind, kind, text: '', need, have: need * (at + driving) / 100, missing: need * (100 - at - driving) / 100,
        bars: ['at', 'driving', 'selected'].map((part, i) => {
            const width = [at, driving, selected][i];
            return { part, width, amount: need * width / 100, need };
        }).filter(bar => bar.width > 0),
    })) });
}
