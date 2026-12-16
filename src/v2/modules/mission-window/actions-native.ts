/** Resolve only controls supplied by the game. Never construct an action URL or submit a form. */
export type Target = { node: HTMLElement; label: string; href: string | null };
export function enabled(node: HTMLElement) {
    if (!node.isConnected || node.closest(':disabled, .disabled, [disabled], [aria-disabled=true], [inert]')) return false;
    // A tab or a collapsed panel may conceal an otherwise enabled action. Stop at our own wrapper.
    for (let el: HTMLElement | null = node; el && !el.matches('.mw-live, .mw-action-sources'); el = el.parentElement) {
        if (el.hidden || el.matches('.hidden, .hide, [aria-hidden=true]')) return false;
        if (el.hasAttribute('data-mwa-hidden') || el.matches('.mw-suppressed')) continue;
        // Folding our vehicle filters hides this wrapper, not the native distance choices inside it.
        if (el.matches('.mw-live[data-panel=vehicles][data-sim-mode]:not([data-extra-filters]) > details:has(> [data-field=distance])')) continue;
        const css = getComputedStyle(el);
        if (css.display === 'none' || css.visibility === 'hidden' || css.pointerEvents === 'none') return false;
    }
    return true;
}

const controls = 'a[href],button,input[type=button]';
const selector = {
    reload: '[id^="mission_reload_request_"] a[href], a[id^="mission_reload_request_"][href]',
    help: '#mission_help, a[href^="/einsaetze/"]:not(.visible-xs, .mw-catalog *, .lssr-type-details *)',
    share: '#mission_alliance_share_btn, a.btn[href$="/alliance"]',
    finish: '#mission_finish_now_btn',
    recall: 'a[href*="backalarm"]',
    groupRecall: 'a[href*="backalarm/"]',
    distance: '[id="group_max_distance"]:not(.visible-xs) a[href]',
    load: '.missing_vehicles_load',
};
const rows = ':is(#mission_vehicle_at_mission,#mission_vehicle_driving,.mw-transfer) tbody tr';
export const sources = [...Object.values(selector), rows, '.building_list_fms', '#new_mission_reply', '[id^="mission_reload_request_"]'].join(',');
const caption = (node: HTMLElement) => node.textContent?.trim() || node.title || node.getAttribute('aria-label') || '';

export function targets(doc: Document, key: string): Target[] {
    const choices: Target[] = [];
    function add(node: HTMLElement, label = caption(node)) {
        if (!node.matches(controls) || node.matches('#alert_btn,.alert_next,.alert_next_alliance,[form="mission-form"],[type=submit]')) return;
        if (node instanceof HTMLButtonElement && node.form && node.type === 'submit') return;
        if (node instanceof HTMLAnchorElement && node.origin !== doc.location.origin) return;
        choices.push({ node, label, href: node.getAttribute('href') });
    }
    if (key === 'requests' || key === 'unitRecall') {
        for (const row of doc.querySelectorAll(rows)) {
            const link = row.querySelector<HTMLAnchorElement>('a[href^="/vehicles/"]:not([href*="backalarm"])');
            if (!link || !/^\/vehicles\/\d+\/?$/u.test(link.pathname)) continue;
            const status = row.querySelector('.building_list_fms');
            if (key === 'requests') {
                const state = /building_list_fms_(\d+)/u.exec(status?.className ?? '')?.[1] ?? status?.textContent?.trim();
                if (state === '5') add(link);
            } else {
                const recall = row.querySelector<HTMLAnchorElement>('a[href*="backalarm"]');
                if (recall && recall.pathname === link.pathname + '/backalarm') add(recall, caption(link));
            }
        }
        return choices;
    }
    const explicit = key === 'help' ? doc.getElementById('mission_help')
        : key === 'share' ? doc.getElementById('mission_alliance_share_btn') : null;
    const query = selector[key as keyof typeof selector];
    if (!query) return choices;
    for (const node of explicit ? [explicit] : doc.querySelectorAll<HTMLElement>(query)) {
        if (key === 'help' && !explicit && node instanceof HTMLAnchorElement) {
            const type = doc.getElementById('mission_general_info')?.dataset.missionType;
            if (node.closest('.visible-xs') || (type && node.pathname !== '/einsaetze/' + type)) continue;
        }
        if (key === 'groupRecall') {
            if (!(node instanceof HTMLAnchorElement) || node.closest('tr') || node.search) continue;
            const prefix = doc.location.pathname.replace(/\/$/u, '') + '/backalarm/';
            if (!node.pathname.startsWith(prefix) || !['driving', 'en_route', 'at_mission', 'on_scene'].includes(node.pathname.slice(prefix.length))) continue;
        }
        if (key === 'recall' || key === 'share') {
            if (node.closest('tr')) continue;
            if (node instanceof HTMLAnchorElement && node.pathname !== doc.location.pathname.replace(/\/$/u, '')
                + (key === 'recall' ? '/backalarm' : '/alliance')) continue;
            if (key === 'recall' && node instanceof HTMLAnchorElement && node.search) continue;
        }
        if (key === 'distance' && (!node.matches('[href*="distance_max="]') || node.closest('.visible-xs'))) continue;
        add(node);
    }
    if (key === 'distance' || key === 'groupRecall') return choices;
    const one = choices.find(({ node }) => enabled(node)) ?? choices[0];
    return one ? [one] : [];
}
