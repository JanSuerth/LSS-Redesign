import { orderedKeys } from './options.ts';
import type { Item } from './types.ts';

const tracks: Record<string, string> = {
    status: '42px', vehicle: 'minmax(0,2fr)', station: 'var(--mwa-station,minmax(0,1.4fr))', eta: '92px',
    crew: '44px', owner: 'var(--mwa-owner,minmax(0,1fr))', actions: 'minmax(44px,auto)',
};

// Even the groups without an ETA cell reserve that column, so the following cells align.
export function assignedGrid(root: HTMLElement, item: Item) {
    const visible = orderedKeys(Object.keys(tracks), item.assignedColumns).filter(key => !item.assignedHidden?.includes(key));
    if (!visible.length) visible.push('vehicle');
    root.style.setProperty('--mwa-sim-track', visible.map(key => '[' + key + '] ' + tracks[key]).join(' '));
}
