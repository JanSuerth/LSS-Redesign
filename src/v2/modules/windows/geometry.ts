// Geometry of free windows (#170, #171), without the DOM: window types, stored shares and the visible area.

export type WindowType = 'missions' | 'vehicles' | 'buildings' | 'other' | 'lssr';

interface Size {
    width: number;
    height: number;
}

/** In CSS pixels of the top page. */
export interface Box extends Size {
    x: number;
    y: number;
}

/** Of the browser window, expressed as fractions. */
export type Shares = Box;

/** Smallest size per window type, so the game's content stays usable. */
export const minimumSizes = {
    missions: { width: 560, height: 360 },
    vehicles: { width: 480, height: 320 },
    buildings: { width: 560, height: 360 },
    other: { width: 480, height: 320 },
    lssr: { width: 360, height: 280 },
} as const satisfies Record<WindowType, Size>;

/**
 * The window type of a frame address. Each type remembers its own position and size.
 */
export function typeOf(src: string | null | undefined): WindowType {
    const match = /^(?:https?:\/\/[^/]+)?\/(missions|vehicles|buildings)\//u.exec(src ?? '');
    return (match?.[1] ?? 'other') as WindowType;
}

/**
 * Where a window type opens before the player gave it a place: where the game opens its windows on a normal page,
 * 35px from the sides, right below the header and 50px above the bottom. Below the panel desktop the game's own
 * calculation gives a far too small box, so it is not used.
 */
export function defaultBox(area: Box): Box {
    return { x: area.x + 35, y: area.y, width: area.width - 70, height: area.height - 50 };
}

/**
 * Fits a box into the visible area: at least its type's minimum, at most the area, and fully inside it.
 */
export function fit(box: Box, area: Box, minimum: Size): Box {
    const width = Math.round(Math.min(area.width, Math.max(minimum.width, box.width)));
    const height = Math.round(Math.min(area.height, Math.max(minimum.height, box.height)));
    const x = Math.round(Math.min(area.x + area.width - width, Math.max(area.x, box.x)));
    const y = Math.round(Math.min(area.y + area.height - height, Math.max(area.y, box.y)));
    return { x, y, width, height };
}

export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/**
 * The box after dragging one edge or corner: the opposite edges stay put, the size stays between the type's
 * minimum and the visible area.
 */
export function resizeBox(start: Box, edge: Edge, dx: number, dy: number, area: Box, minimum: Size): Box {
    const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));
    let { x, y, width, height } = start;
    const right = x + width;
    const bottom = y + height;
    if (edge.includes('e')) width = clamp(width + dx, Math.min(minimum.width, area.width), area.x + area.width - x);
    if (edge.includes('s')) height = clamp(height + dy, Math.min(minimum.height, area.height), area.y + area.height - y);
    if (edge.includes('w')) {
        x = clamp(x + dx, area.x, right - minimum.width);
        width = right - x;
    }
    if (edge.includes('n')) {
        y = clamp(y + dy, area.y, bottom - minimum.height);
        height = bottom - y;
    }
    return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
}

export function toShares(box: Box, view: Size): Shares {
    const round = (value: number) => Math.round(value * 10000) / 10000;
    return { x: round(box.x / view.width), y: round(box.y / view.height),
        width: round(box.width / view.width), height: round(box.height / view.height) };
}

export function fromShares(shares: Shares, view: Size): Box {
    return { x: shares.x * view.width, y: shares.y * view.height,
        width: shares.width * view.width, height: shares.height * view.height };
}

/**
 * Stored shares per window type, or an empty record for anything this version cannot read.
 */
export function readPlaces(value: unknown): Partial<Record<WindowType, Shares>> {
    if (!value || typeof value !== 'object') return {};
    const stored = value as { version?: unknown; places?: unknown };
    if (stored.version !== 1) return {};
    const places = stored.places;
    if (!places || typeof places !== 'object') return {};
    const result: Partial<Record<WindowType, Shares>> = {};
    for (const type of Object.keys(minimumSizes) as WindowType[]) {
        const shares = (places as Record<string, unknown>)[type];
        if (!shares || typeof shares !== 'object') continue;
        const entry = shares as Record<string, unknown>;
        const values = [entry.x, entry.y, entry.width, entry.height];
        if (!values.every((item): item is number => typeof item === 'number' && Number.isFinite(item) && item >= -1 && item <= 2)) continue;
        const [x, y, width, height] = values;
        if (width > 0 && height > 0) result[type] = { x, y, width, height };
    }
    return result;
}
