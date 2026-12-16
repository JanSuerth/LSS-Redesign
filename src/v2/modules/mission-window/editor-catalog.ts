import { catalogGroup, catalogList, catalogQuantities, catalogSummary } from './catalog.ts';
import { titleCase } from './editor-fields.ts';
import type { Item, Text } from './types.ts';

export function sampleCatalog(doc: Document, item: Item, key: string, t: Text): HTMLElement[] {
    const heading = t('editor.label' + titleCase(key));
    const sample = t('editor.sample' + titleCase(key), { n: 6 });
    if (item.panel === 'help') {
        if (key === 'patients' || key === 'prisoners') {
            const [, range] = t('editor.sampleHelp' + titleCase(key)).split(' · ');
            return [catalogGroup(doc, [catalogSummary(doc, heading, range)])];
        }
        if (key === 'expansions' || key === 'followups') {
            const mission = t(key === 'expansions' ? 'editor.sampleCategory' : 'editor.sampleFollowups');
            return [catalogGroup(doc, catalogList(doc, heading, [mission]))];
        }
    }

    const values = key === 'conditions' ? [[t('option.average_min_fire_personnel'), '6']]
        : sample.split(' · ').map(line => {
            const [count, name] = line.split(' × ');
            if (name) return [name, count];
            const metric = /^(.*?) ([\d.,]+(?: l)?)$/u.exec(line);
            return metric ? [metric[1], metric[2]] : [line, '–'];
        });
    const rows = values.map(([name, count], i) => ({
        name,
        count,
        chance: item.panel === 'help' && key === 'vehicles' && i === 1 ? 50 : undefined,
        coverage: item.panel === 'help' && key === 'vehicles' ? (i === 0 ? ['1', '0', '1'] : ['0', '0', '?']) : undefined,
    }));
    return [catalogGroup(doc, catalogQuantities(doc, item, key, t, rows))];
}
