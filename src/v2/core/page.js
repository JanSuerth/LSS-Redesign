/**
 * The game page the script runs on. A module lists the pages it runs on.
 * @typedef {'overview' | 'mission' | 'window' | 'other'} Page
 */

// The same game windows v1 recognises (src/layout/03-entry.js).
const windowPaths = /^\/(?:(?:buildings|vehicles)\/\d+|tasks\/index|aaos|settings\/index|verband(?:\/(?:news|mitglieder|kasse|gebauede|bereitstellungsraume))?|alliance_threads|alliance_messages|schoolings)\/?$/u;

/**
 * Classifies the current document. Frames from another origin are never touched.
 * @param {Location} place
 * @param {boolean} framed
 * @param {Document} doc
 * @returns {Page}
 */
export function pageOf(place, framed, doc) {
    if (/^\/missions\/\d+\/?$/u.test(place.pathname)) return 'mission';
    if (windowPaths.test(place.pathname)) return 'window';
    // Signed out, the start page has no game map: it is not the overview.
    const signedInMap = doc.getElementById('map_outer')?.contains(doc.getElementById('map'));
    if (!framed && place.pathname === '/' && !new URLSearchParams(place.search).has('mapview') && signedInMap) return 'overview';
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
