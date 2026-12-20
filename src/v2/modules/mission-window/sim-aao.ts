import { sessionChoice } from './session-choice.ts';
import type { Text } from './types.ts';

// Keep native shortcuts and the tab order intact. Count clipped rules rather than
// hiding them, including those inside a category with its own horizontal scroll.
function fitRules(body: HTMLElement, group: HTMLElement, more: HTMLButtonElement, search: HTMLInputElement | null, t: Text) {
    let frame = 0;
    more.setAttribute('aria-controls', group.id);
    function measure() {
        frame = 0;
        const searching = !!search?.value.trim();
        const expanded = more.getAttribute('aria-expanded') === 'true';
        body.toggleAttribute('data-mw-expanded', searching || expanded);
        if (searching || expanded) {
            if (more.hidden !== searching) more.hidden = searching;
            more.removeAttribute('title');
            more.removeAttribute('aria-description');
            return;
        }
        const strip = group.getBoundingClientRect();
        if (!strip.width) return;
        const bounds = new Map<Element, DOMRect>();
        let overflow = 0;
        for (const rule of group.querySelectorAll('.aao_btn, a.aao')) {
            const box = rule.getBoundingClientRect();
            if (!box.width) continue;
            const row = rule.closest('.tab-pane > .row');
            if (row && !bounds.has(row)) bounds.set(row, row.getBoundingClientRect());
            const inner = row ? bounds.get(row)! : strip;
            if (box.left < Math.max(strip.left, inner.left) - 0.5 || box.right > Math.min(strip.right, inner.right) + 0.5) overflow++;
        }
        // A category tab or another game control can be beyond the last rule.
        const hide = !overflow && group.scrollWidth <= group.clientWidth;
        if (more.hidden !== hide) more.hidden = hide;
        const expand = t('option.expand');
        const caption = overflow ? t('native.moreRules', { count: overflow }) : expand;
        if (more.textContent !== caption) more.textContent = caption;
        const description = t('option.expandRules');
        if (more.title !== description) {
            more.title = description;
            more.setAttribute('aria-description', description);
        }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(group);
    body.addEventListener('mw-rule-counts', schedule);
    group.addEventListener('scroll', schedule, true);
    group.ownerDocument.fonts.addEventListener('loadingdone', schedule);
    more.addEventListener('click', schedule);
    return () => {
        resize.disconnect();
        body.removeEventListener('mw-rule-counts', schedule);
        group.removeEventListener('scroll', schedule, true);
        group.ownerDocument.fonts.removeEventListener('loadingdone', schedule);
        more.removeEventListener('click', schedule);
        cancelAnimationFrame(frame);
    };
}

// Bootstrap normally activates a category on click. Restore only its presentation,
// without clicking a game control or retaining a player's category names or IDs.
function rememberCategory(body: HTMLElement, group: HTMLElement) {
    const links = body.querySelectorAll<HTMLAnchorElement>(':is(#aao-tabs, #mission-aao-group .nav-tabs) li > a[href^="#"]');
    if (!links.length || body.dataset.groups === 'true') return () => {};
    const doc = body.ownerDocument;
    const choice = sessionChoice(doc, 'aao-category-' + links.length);
    const entries = [...links].map(link => {
        const pane = doc.getElementById(link.hash.slice(1));
        return pane?.matches('.tab-pane') && group.contains(pane) ? { link, tab: link.parentElement!, pane } : null;
    });
    const active = () => entries.findIndex(entry => entry?.tab.classList.contains('active'));
    const current = entries[active()];
    const saved = entries[Number(choice.get() ?? -1)];
    const restore: (() => void)[] = [];
    if (current && saved && current !== saved && current.pane.parentElement === saved.pane.parentElement
        && current.pane.classList.contains('active')) {
        for (const entry of [current, saved]) {
            const on = entry === saved;
            for (const node of [entry.tab, entry.pane]) {
                node.classList.toggle('active', on);
                restore.push(() => node.classList.toggle('active', !on));
            }
            const wasIn = entry.pane.classList.contains('in');
            entry.pane.classList.toggle('in', on);
            restore.push(() => entry.pane.classList.toggle('in', wasIn));
            for (const attr of ['aria-expanded', 'aria-selected']) {
                const before = entry.link.getAttribute(attr);
                if (before === null) continue;
                entry.link.setAttribute(attr, String(on));
                restore.push(() => entry.link.setAttribute(attr, before));
            }
        }
    }
    const observer = new MutationObserver(() => {
        const index = active();
        if (index >= 0) choice.set(String(index));
        if (entries[index] !== saved) restore.length = 0;
    });
    for (const entry of entries) if (entry) observer.observe(entry.tab, { attributeFilter: ['class'] });
    return () => {
        observer.disconnect();
        for (const reset of restore) reset();
    };
}

// The tabs switch the existing availability filter. Never proxy a game shortcut
// or clone its button: the game owns both availability and click handling.
export function simAao(body: HTMLElement, t: Text) {
    const tools = body.querySelector<HTMLElement>('.mw-filters');
    const group = body.querySelector<HTMLElement>('#mission-aao-group');
    if (!tools || !group) return () => {};
    const doc = body.ownerDocument;
    const search = tools.querySelector<HTMLInputElement>('[data-filter=search]');
    if (search) search.placeholder = t('option.filterRules');
    const match = tools.querySelector<HTMLInputElement>('[data-filter=match]');
    const categoryCleanup = rememberCategory(body, group);
    const matched = doc.createElement('small');
    const total = doc.createElement('small');
    if (match && match.parentElement) {
        const label = match.parentElement;
        match.type = 'radio';
        match.name = 'mw-aao-filter';
        // Let the wrapping label announce both the name and its live count.
        match.removeAttribute('aria-label');
        const choice = sessionChoice(doc, 'aao-filter');
        match.checked = choice.get() !== 'all';
        match.onchange = () => choice.set('match');
        label.append(' ', matched);
        const all = doc.createElement('input');
        all.type = 'radio';
        all.name = match.name;
        all.checked = !match.checked;
        all.onchange = () => choice.set('all');
        all.dataset.filter = 'all';
        const other = doc.createElement('label');
        other.append(all, t('option.all'), ' ', total);
        tools.prepend(label, other);
    }
    const empty = Object.assign(doc.createElement('span'), { className: 'mw-aao-empty', hidden: true, textContent: t('option.noRules') });
    empty.setAttribute('role', 'status');
    group.before(empty);
    // Only the game's first availability pass blocks the strip. Some editions
    // leave all rules grey indefinitely, so keep the v1 five-second limit.
    let ready = false;
    let timer: number | undefined;
    const counts = (event: Event) => {
        const detail = (event as CustomEvent<{ matching: number; total: number; shown: number; pending: boolean }>).detail;
        if (detail.total && !detail.pending) ready = true;
        const loading = !ready && detail.pending;
        if (loading && timer === undefined) {
            timer = window.setTimeout(() => {
                ready = true;
                tools.dispatchEvent(new Event('input'));
            }, 5000);
        } else if (!loading) {
            window.clearTimeout(timer);
            timer = undefined;
        }
        if (loading !== tools.hasAttribute('aria-busy')) {
            if (loading) tools.setAttribute('aria-busy', 'true');
            else tools.removeAttribute('aria-busy');
            if (search) search.disabled = loading;
            matched.hidden = total.hidden = loading;
            empty.textContent = t(loading ? 'native.rulesLoading' : 'option.noRules');
        }
        if (matched.textContent !== String(detail.matching)) matched.textContent = String(detail.matching);
        if (total.textContent !== String(detail.total)) total.textContent = String(detail.total);
        empty.hidden = !loading && (detail.shown > 0 || !detail.total);
    };
    body.addEventListener('mw-rule-counts', counts);
    const more = tools.querySelector<HTMLButtonElement>('button[aria-expanded]:not([aria-label])');
    const stop = more && fitRules(body, group, more, search, t);
    tools.dispatchEvent(new Event('input'));
    return () => {
        window.clearTimeout(timer);
        categoryCleanup();
        stop?.();
        body.removeEventListener('mw-rule-counts', counts);
        empty.remove();
    };
}

export const simAaoStyle = `
/* Only the unmeasured, automatic SimModus track consumes this property.
   The editor's saved sizes and any manually resized rows keep their own track. */
#mw-area .mw-split:has(> .mw-panel[data-panel=aao] > .mw-live[data-sim-mode]:is([data-mw-expanded],[data-view=table]):not([data-mw-folded])) {
    --mw-aao-height:fit-content(clamp(80px,30vh,360px)); }
#mw-area .mw-panel[data-panel=aao]:has(> .mw-live[data-sim-mode][data-mw-expanded]) { min-height:80px; }
#mw-area .mw-panel[data-panel=aao]:has(> .mw-live[data-sim-mode]) > .mw-panel-title::before {
    content:''; width:9px; height:7px; transform:rotate(30deg) skewX(-30deg) scale(.8);
    border:1px solid currentColor; box-shadow:2px 2px var(--lssr-surface-2), 3px 3px currentColor; margin-inline-end:7px; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters {
    min-height:34px; padding-block:2px; gap:5px; align-items:center; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters label {
    position:relative; font-size:12px; font-weight:500; color:var(--lssr-text);
    padding:3px 7px; border-bottom:2px solid transparent; gap:5px; flex:none; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters input[type=radio] {
    position:absolute; inset:0; width:100%; height:100%; opacity:0; cursor:pointer; margin:0; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters label:has(:checked) {
    font-weight:700; border-color:var(--lssr-primary); }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters label:focus-within {
    outline:2px solid var(--lssr-primary); outline-offset:-2px; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters label small { font-size:11px; font-weight:600; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters input[type=search] {
    max-width:160px; min-width:56px; padding-inline:8px; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters > button {
    min-width:26px; padding:2px; line-height:1; cursor:pointer; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters > button[aria-label] {
    font-size:0; order:2; margin-inline-start:0; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters > button[aria-label]::before {
    content:''; display:inline-block; width:8px; height:8px; transform:translateY(-2px) rotate(45deg);
    border-right:1.5px solid currentColor; border-bottom:1.5px solid currentColor; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters > button[aria-expanded=true]::before {
    transform:translateY(2px) rotate(225deg); }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters > button:not([aria-label]) {
    margin-inline-start:auto; white-space:nowrap; min-width:max-content; font-size:12px; padding-inline:7px; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters > button[aria-controls="mission-aao-group"] {
    background:var(--lssr-surface-3); font-variant-numeric:tabular-nums; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters > button[aria-controls="mission-aao-group"]:hover {
    background:var(--lssr-surface); }
#mw-area .mw-live[data-sim-mode][data-panel=aao] .mw-filters > button[aria-label]:has(+ button[hidden]) { margin-inline-start:auto; }
#mw-area .mw-live[data-sim-mode][data-mw-folded] .mw-filters > button:not([aria-label]) { display:none; }
#mw-area .mw-live[data-sim-mode][data-mw-folded] .mw-filters > button[aria-label] { margin-inline-start:auto; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] > [data-field=list] { padding:5px 9px; }
#mw-area .mw-live[data-sim-mode] #mission-aao-group > #mission_aao_no_category { order:-1; }
#mw-area .mw-live[data-sim-mode][data-view=compact][data-mw-expanded] #mission-aao-group {
    display:flex; flex-wrap:wrap; gap:5px; align-items:start; }
#mw-area .mw-live[data-sim-mode][data-view=compact]:not([data-mw-expanded]) #mission-aao-group > div:has(> #aao-tabs) {
    min-width:min(100%,320px); }
#mw-area .mw-live[data-sim-mode] #mission-aao-group .aao_btn {
    font-size:12px; font-weight:600; padding:3px 7px; min-height:26px; }
#mw-area .mw-live[data-sim-mode] #mission-aao-group .aao_btn > .label:has(.glyphicon) {
    display:inline-block; border-radius:50%; vertical-align:1px; min-width:0; width:7px; height:7px;
    padding:0; font-size:0; overflow:hidden; }
#mw-area .mw-live[data-sim-mode] #mission-aao-group .aao_btn > .label .glyphicon { font-size:0; }
#mw-area .mw-live[data-sim-mode]:has(> .mw-filters[aria-busy=true]) #mission-aao-group,
#mw-area .mw-live[data-sim-mode]:has(> .mw-filters[aria-busy=true]) button[aria-controls="mission-aao-group"] { display:none; }
#mw-area .mw-live[data-sim-mode]:has(> .mw-filters[aria-busy=true]) .mw-aao-empty { padding-block:5px; }
#mw-area .mw-live[data-sim-mode]:has(> .mw-filters[aria-busy=true]) .mw-aao-empty::before {
    content:''; display:inline-block; width:10px; height:10px; margin-inline-end:7px;
    border-radius:50%; border:2px solid var(--lssr-field); border-top-color:var(--lssr-primary); }
@media (prefers-reduced-motion:no-preference) {
    #mw-area .mw-live[data-sim-mode]:has(> .mw-filters[aria-busy=true]) .mw-aao-empty::before { animation:mw-aao-spin 1s linear infinite; }
}
@keyframes mw-aao-spin { to { transform:rotate(1turn); } }
#mw-area .mw-live[data-sim-mode] .mw-aao-empty { display:block; font-size:12px; color:var(--lssr-muted); }
`;
