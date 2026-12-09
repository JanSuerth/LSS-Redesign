/**
 * The game page the script runs on. A module lists the pages it runs on.
 * @typedef {'overview' | 'mission' | 'window' | 'other'} Page
 */

const windowPaths = /^\/(?:(?:buildings|vehicles)\/\d+|tasks\/index|aaos|settings\/index|schoolings)\/?$/u;

/**
 * Classifies the current document. Frames from another origin are never touched.
 * @param {Location} place
 * @param {boolean} framed
 * @returns {Page}
 */
export function pageOf(place, framed) {
    if (/^\/missions\/\d+\/?$/u.test(place.pathname)) return 'mission';
    if (windowPaths.test(place.pathname)) return 'window';
    if (!framed && place.pathname === '/' && !new URLSearchParams(place.search).has('mapview')) return 'overview';
    return 'other';
}

/** Whether this document is a frame of a page from the same origin, or the top page itself. */
export function sameOriginTop() {
    if (window.top === window.self) return true;
    try {
        return window.top.location.origin === location.origin;
    } catch {
        return false;
    }
}
