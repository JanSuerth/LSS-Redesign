import type { Text } from './types.ts';

/** En route is additional information. Keep the game's original missing count intact. */
export function missingRow(doc: Document, t: Text, row: { label: string; countText: string; amount: number; pending: number }) {
    const line = doc.createElement('div');
    const name = Object.assign(doc.createElement('span'), { textContent: row.label });
    const count = Object.assign(doc.createElement('strong'), { textContent: row.countText });
    count.dataset.label = t('people.missing');
    line.append(name, ' ', count);
    if (row.pending) {
        line.dataset.pending = row.pending >= row.amount ? 'all' : 'some';
        line.append(Object.assign(doc.createElement('small'), {
            className: 'mw-pending', textContent: t('people.pending', { n: row.pending }),
        }));
    }
    return line;
}
