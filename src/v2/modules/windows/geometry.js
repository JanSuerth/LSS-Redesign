// Geometry of free windows (#170, #171), without the DOM: window types, stored shares and the visible area.

/**
 * @typedef {'missions' | 'vehicles' | 'buildings' | 'other' | 'lssr'} WindowType
 * @typedef {{ x: number, y: number, width: number, height: number }} Box In CSS pixels of the top page.
 * @typedef {{ x: number, y: number, width: number, height: number }} Shares Of the browser window, 0 to 1.
 */

/** Smallest size per window type, so the game's content stays usable. */
export const minimumSizes = /** @type {const} */ ({
    missions: { width: 560, height: 360 },
    vehicles: { width: 480, height: 320 },
    buildings: { width: 560, height: 360 },
    other: { width: 480, height: 320 },
    lssr: { width: 360, height: 280 },
});

/**
 * The window type of a frame address. Each type remembers its own position and size.
 * @param {string | null | undefined} src
 * @returns {WindowType}
 */
export function typeOf(src) {
    const match = /^(?:https?:\/\/[^/]+)?\/(missions|vehicles|buildings)\//u.exec(src ?? '');
    return /** @type {WindowType} */ (match?.[1] ?? 'other');
}

/**
 * Where a window type opens before the player gave it a place: where the game opens its windows on a normal page,
 * 35px from the sides, right below the header and 50px above the bottom. Below the panel desktop the game's own
 * calculation gives a far too small box, so it is not used.
 * @param {Box} area The visible area below the header.
 * @returns {Box}
 */
export function defaultBox(area) {
    return { x: area.x + 35, y: area.y, width: area.width - 70, height: area.height - 50 };
}

/**
 * Fits a box into the visible area: at least its type's minimum, at most the area, and fully inside it.
 * @param {Box} box
 * @param {Box} area
 * @param {{ width: number, height: number }} minimum
 * @returns {Box}
 */
export function fit(box, area, minimum) {
    const width = Math.round(Math.min(area.width, Math.max(minimum.width, box.width)));
    const height = Math.round(Math.min(area.height, Math.max(minimum.height, box.height)));
    const x = Math.round(Math.min(area.x + area.width - width, Math.max(area.x, box.x)));
    const y = Math.round(Math.min(area.y + area.height - height, Math.max(area.y, box.y)));
    return { x, y, width, height };
}

/** @typedef {'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'} Edge */

/**
 * The box after dragging one edge or corner: the opposite edges stay put, the size stays between the type's
 * minimum and the visible area.
 * @param {Box} start
 * @param {Edge} edge
 * @param {number} dx
 * @param {number} dy
 * @param {Box} area
 * @param {{ width: number, height: number }} minimum
 * @returns {Box}
 */
export function resizeBox(start, edge, dx, dy, area, minimum) {
    const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));
    let { x, y, width, height } = start;
    const right = x + width;
    const bottom = y + height;
    if (edge.includes('e')) width = clamp(width + dx, minimum.width, area.x + area.width - x);
    if (edge.includes('s')) height = clamp(height + dy, minimum.height, area.y + area.height - y);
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

/**
 * @param {Box} box
 * @param {{ width: number, height: number }} view The browser window.
 * @returns {Shares}
 */
export function toShares(box, view) {
    const round = value => Math.round(value * 10000) / 10000;
    return { x: round(box.x / view.width), y: round(box.y / view.height),
        width: round(box.width / view.width), height: round(box.height / view.height) };
}

/**
 * @param {Shares} shares
 * @param {{ width: number, height: number }} view
 * @returns {Box}
 */
export function fromShares(shares, view) {
    return { x: shares.x * view.width, y: shares.y * view.height,
        width: shares.width * view.width, height: shares.height * view.height };
}

/**
 * Stored shares per window type, or an empty record for anything this version cannot read.
 * @param {unknown} value
 * @returns {Partial<Record<WindowType, Shares>>}
 */
export function readPlaces(value) {
    if (!value || typeof value !== 'object' || /** @type {{ version?: unknown }} */ (value).version !== 1) return {};
    const places = /** @type {{ places?: unknown }} */ (value).places;
    if (!places || typeof places !== 'object') return {};
    /** @type {Partial<Record<WindowType, Shares>>} */
    const result = {};
    for (const type of /** @type {WindowType[]} */ (Object.keys(minimumSizes))) {
        const shares = /** @type {Record<string, unknown>} */ (places)[type];
        if (!shares || typeof shares !== 'object') continue;
        const { x, y, width, height } = /** @type {Record<string, unknown>} */ (shares);
        const values = [x, y, width, height];
        if (values.every(item => typeof item === 'number' && Number.isFinite(item) && item >= -1 && item <= 2)
            && /** @type {number} */ (width) > 0 && /** @type {number} */ (height) > 0) {
            result[type] = /** @type {Shares} */ ({ x, y, width, height });
        }
    }
    return result;
}
