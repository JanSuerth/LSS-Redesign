import { lineIcon } from './icons.ts';
import { builtins } from './builtins.ts';
import { simFrame } from './editor-model.ts';
import { dockPicked } from './sim-fleet.ts';
import type { Layout, Text, Tree } from './types.ts';

// Reuse the visible information fields so collapsed or hidden details stay private.
export function headerFacts(header: HTMLElement, left: Element, id: string, t: Text) {
    const doc = header.ownerDocument;
    const info = left.querySelector('.mw-live[data-panel=info]');
    const general = left.querySelector('#mission_general_info');
    const fact = (key: string, fallback: string) => {
        const node = info?.querySelector('[data-field=' + key + ']');
        if (!node) return info ? fallback : '';
        return node.parentElement === info && !node.classList.contains('mw-suppressed') ? node.textContent?.trim() : '';
    };
    const meta = doc.createElement('span');
    meta.className = 'mw-sim-meta';
    function update() {
        const title = general?.querySelector<HTMLElement>('#missionH1');
        const value = fact('created', title?.dataset.originalTitle || title?.title || '') ?? '';
        const clock = value.match(/\b\d{1,2}:\d{2}\b/u)?.[0];
        const author = fact('creator', general?.querySelector('a[href^="/profile/"]')?.textContent?.trim() ?? '');
        const label = [clock, author].filter(Boolean).join(' · ');
        const tooltip = [value, author].filter(Boolean).join(' · ');
        if (meta.textContent !== label) meta.textContent = label;
        if (meta.title !== tooltip) meta.title = tooltip;
    }
    const observer = new MutationObserver(update);
    if (!header.closest('dialog')) {
        if (info) observer.observe(info, { childList: true, subtree: true, characterData: true });
        if (general) observer.observe(general, { childList: true, subtree: true, characterData: true,
            attributeFilter: ['title', 'data-original-title'] });
    }
    update();
    const number = doc.createElement('span');
    number.className = 'mw-sim-number';
    number.title = t('simState.number');
    if (id) number.textContent = '#' + id;
    header.querySelector('.mw-sim-state')?.before(meta);
    header.append(number);
    return () => {
        observer.disconnect();
        meta.remove();
        number.remove();
    };
}

const scope = '.mw-stage[data-sim-mode]';
export const simHeaderStyle = `
#iframe-inside-container.mw-host ${scope} > .mission_header_info {
    align-items:stretch; padding:0; gap:0; min-height:38px; }
${scope} .mission_header_info > .mw-quick { order:-1; border:0; margin:0; padding:3px; }
${scope} .mission_header_info > .mw-tools { order:1; padding:3px 5px; }
${scope} #mission_progress_info { padding:0 20px; gap:10px; font-size:13px; font-weight:600; }
${scope} #mission_progress_info .progress-bar { background-color:var(--mw-tone); }
${scope} .mw-sim-number:not(:empty) {
    display:flex; align-items:center; padding:0 10px; font-size:12px; font-weight:600; white-space:nowrap; }
${scope} .mw-sim-number { font-family:var(--mw-mono); border-inline-end:1px solid var(--lssr-line); }
${scope} .mw-sim-meta { display:block; align-self:center; max-width:19ch; padding:0 8px; font-size:12px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--lssr-muted); }
${scope} #mission_progress_info.mw-waiting { padding-inline:6px; font-size:12px; text-wrap:balance; }
${scope} #mission_progress_info > :is(.mission_header_info_progress,span) { margin-inline:0; }
${scope} > .mission_header_info > .mw-navigation :is(.btn,button,a)[data-mw-nav] {
    min-width:24px; justify-content:center; padding-inline:6px; }
${scope} > .mission_header_info > .mw-navigation [data-mw-nav]:focus-visible {
    outline:2px solid currentColor; outline-offset:-3px; }
/* Live links use generated labels, while the editor and delegated controls use spans.
   Keep the direction in the accessible name and leave both arrows and counters in flow. */
@media (max-width:1240px) {
    ${scope} > .mission_header_info .mw-navigation .mw-nav-label,
    ${scope} .mw-navigation #mission_previous_mission_btn[data-mw-label]::after,
    ${scope} .mw-navigation #mission_next_mission_btn[data-mw-label]::before {
        position:absolute; clip-path:inset(50%); width:1px; height:1px; overflow:hidden; }
    ${scope} > .mission_header_info > .mw-navigation :is(.btn,button,a)[data-mw-nav] { padding-inline:4px; }
    ${scope} .mw-sim-meta { max-width:9ch; }
    ${scope} .mw-sim-number:not(:empty) { padding-inline:6px; }
    ${scope} .mission_header_info #mission_progress_info { flex-basis:100px; padding-inline:8px; }
}
@media (max-width:1300px) {
    ${scope} .mission_header_info:has(#mission_progress_info.mw-waiting) .mw-tools > button > span { display:none; }
    ${scope} #mission_progress_info.mw-waiting ~ .mw-sim-state { font-size:12px; padding-inline:6px; }
    ${scope} #mission_progress_info.mw-waiting ~ .mw-sim-number:not(:empty) { padding-inline:4px; }
}
@media (max-width:1040px) {
    ${scope} .mission_header_info .mw-sim-state { font-size:12px; padding:4px 8px; }
    ${scope} .mw-sim-meta { max-width:6ch; padding-inline:3px; }
    ${scope} .mw-tools > select { max-width:94px; font-size:13px; padding-inline:2px; }
}
@media (max-width:1000px) {
    ${scope} .mission_header_info .mw-quick button:has(.mw-symbol) { min-width:26px; padding-inline:2px; }
    ${scope} #mission_progress_info.mw-waiting ~ .mw-sim-meta { display:none; }
}
@media (max-width:900px) {
    ${scope} .mw-sim-meta, ${scope} .mw-sim-state > .mw-symbol { display:none; }
    ${scope} .mission_header_info .mw-sim-state { padding-inline:4px; }
    ${scope} .mission_header_info > .mw-tools { padding-inline:1px; gap:1px; }
    ${scope} .mission_header_info #mission_progress_info { flex-basis:76px; font-size:12px; padding-inline:4px; gap:4px; }
    ${scope} #mission_progress_info .mission_header_info_progress { min-width:24px; }
    ${scope} .mission_header_info #mission_progress_info.mw-waiting {
        order:2; flex-basis:100%; justify-content:center; padding-block:2px; }
    ${scope} .mw-sim-number:not(:empty) { padding-inline:3px; font-size:11px; }
}
${scope} :is(.mw-sim-number,.mw-sim-meta):empty { display:none; }
${scope} .mw-sim-state {
    display:flex; align-items:center; justify-content:center; gap:6px; padding:0 16px;
    background:var(--mw-tone); color:var(--mw-tone-text); font-size:14px; font-weight:600; }
${scope}[data-tone=r] { --mw-tone:var(--lssr-error); --mw-tone-text:var(--lssr-on-error); }
${scope}[data-tone=y] { --mw-tone:var(--lssr-warning); --mw-tone-text:var(--lssr-on-warning); }
${scope}[data-tone=g] { --mw-tone:var(--lssr-success); --mw-tone-text:var(--lssr-on-success); }
${scope}[data-tone=b] { --mw-tone:var(--lssr-info); --mw-tone-text:var(--lssr-on-info); }
${scope} .mw-sim-frame { position:relative; gap:0; }
${scope} .mw-sim-frame:not([data-mwe-track-override]) { grid-template-columns:400px minmax(0,1fr) !important; }
${scope} .mw-sim-left {
    background:var(--lssr-surface-2); border-inline-end:4px solid var(--lssr-surface-3); gap:0; }
${scope} .mw-sim-left .mw-panel { background:transparent; }
#mw-area .mw-sim-left .mw-panel-title { padding:7px 10px; font-weight:700; }
${scope} .mw-sim-left .mw-panel[data-panel=info] > .mw-panel-title { order:-1; }
${scope} .mw-sim-left #mission_general_info { flex:none; margin:8px 10px 0; gap:10px; }
${scope} .mw-sim-left #mission_general_info > div:has(img) {
    display:grid; place-items:center; width:40px; height:40px; flex:none; background:var(--mw-tone); }
${scope} .mw-sim-left #mission_general_info img { max-width:32px; max-height:32px; }
${scope} .mw-sim-left #missionH1 { font-size:15px; }
${scope} .mw-sim-left .mw-panel[data-panel=missing]:has(.mw-comparison:not(:empty)) .mw-panel-title {
    box-shadow:inset 3px 0 var(--lssr-error); }
${scope} .mw-sim-rail { display:none; }
@container (max-width:1199px) {
    ${scope} .mw-sim-frame:not([data-mwe-track-override]) { grid-template-columns:320px minmax(0,1fr) !important; }
}
@container (max-width:999px) {
    ${scope} .mw-sim-frame[data-kind=row] { grid-template-columns:48px minmax(0,1fr) !important; }
    ${scope} .mw-sim-rail { display:flex; flex-direction:column; align-items:center; gap:4px;
        padding:8px 0; background:var(--lssr-surface-2); overflow:auto; }
    ${scope} .mw-sim-rail button { display:grid; place-items:center; height:36px; width:36px; flex:none; position:relative;
        border:0; background:transparent; color:var(--lssr-text); font-size:18px; cursor:pointer; }
    ${scope} .mw-sim-rail button[hidden] { display:none; }
    ${scope} .mw-sim-rail button b { position:absolute; top:-2px; right:-3px; padding:0 4px; min-width:16px;
        text-align:center; font:700 11px/16px var(--lssr-font); font-variant-numeric:tabular-nums;
        color:var(--lssr-on-error); background:var(--lssr-error); border-radius:var(--lssr-radius); }
    ${scope} .mw-sim-rail button:is(:hover,[aria-expanded=true]) { background:var(--lssr-surface-3); }
    ${scope} .mw-sim-rail button[aria-expanded=true] { box-shadow:inset 3px 0 var(--lssr-primary); color:var(--lssr-text); }
    ${scope} .mw-sim-rail button:focus-visible { outline:2px solid var(--lssr-text); }
    ${scope} .mw-sim-left { display:none; }
    ${scope} .mw-sim-left[data-open] { display:grid; position:absolute; inset:0 auto 0 48px;
        z-index:5; width:min(360px,80vw); box-shadow:8px 0 24px #0004; }
}
`;

// Use the same structural checks after a save, an import and in the editor.
// A moved selection is independent, and a redesigned root must never lose a
// complete column to a narrow-window rail that has no buttons for its panels.
export function simColumns(tree: HTMLElement, layout: Layout, t: Text) {
    const selection = tree.querySelector('.mw-panel[data-panel=selection]');
    const pair = selection?.parentElement;
    if (pair?.matches('[data-kind=row]') && pair.querySelector(':scope > [data-panel=dispatch]')
        && pair.parentElement?.querySelector(':scope > [data-panel=vehicles]')) dockPicked(tree);
    // Edge docking wraps the original columns in a new split. Find the actual
    // pair instead of treating its new parent as the SimModus frame.
    const source = simFrame(layout.root);
    if (!source || source.node.kind !== 'row') return;
    const root = source.node;
    const frame = tree.querySelector<HTMLElement>('[data-mw-path="' + source.path + '"]');
    const left = frame?.querySelector<HTMLElement>(':scope > [data-kind=column]');
    if (!frame || !left) return;
    const defaults = builtins(t).find(item => item.simMode)?.root;
    if (defaults?.kind !== 'row') return;
    function apply(element: HTMLElement, node: Tree, base: Tree) {
        const tracks = (value: Tree) => value.kind === 'panel' ? '' : JSON.stringify(value.sizes);
        const changed = tracks(node) !== tracks(base) || (node.kind !== 'panel' && node.limits?.some(size => size !== 'auto'));
        element.toggleAttribute('data-mwe-track-override', !!changed);
    }
    apply(frame, root, defaults);
    apply(left, root.children[0], defaults.children[0]);
    frame.classList.add('mw-sim-frame');
    left.classList.add('mw-sim-left');
    return { frame, left };
}

export function simHeader(doc: Document, header: HTMLElement, tree: HTMLElement, layout: Layout, t: Text) {
    const stage = header.parentElement!;
    const columns = simColumns(tree, layout, t);
    if (!columns) return () => {};
    const { frame, left } = columns;
    const general = header.querySelector<HTMLElement>('#mission_general_info');
    const anchor = doc.createComment('mission title');
    if (general) {
        general.before(anchor);
        const info = left.querySelector('.mw-panel[data-panel=info]');
        info?.prepend(general);
        // The native heading already supplies content even when all optional facts are hidden.
        const empty = info?.querySelector<HTMLElement>('.mw-live > .mw-empty');
        if (empty) empty.hidden = true;
    }

    const state = Object.assign(doc.createElement('div'), { className: 'mw-sim-state' });
    state.setAttribute('role', 'status');
    const ns = 'http://www.w3.org/2000/svg';
    const icon = doc.createElementNS(ns, 'svg');
    icon.classList.add('mw-symbol');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('viewBox', '0 0 24 24');
    const shape = doc.createElementNS(ns, 'path');
    icon.append(shape);
    const circle = 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0';
    const symbols = { r: circle + 'M12 6v7m0 4v.1', y: circle + 'M12 6v6l4 2',
        g: circle + 'M7 12l3 3 7-7', b: 'M3 5h18v16H3zM3 9h18M7 3v4m10-4v4M9 15l2 2 4-4' };
    header.append(state);
    const clearFacts = headerFacts(header, left, /^\/missions\/(\d+)(?:\/|$)/u.exec(doc.location.pathname)?.[1] ?? '', t);
    const progress = header.querySelector('#mission_progress_info');
    const missing = left.querySelector('.mw-panel[data-panel=missing] [data-field=requirements]');
    const units = tree.querySelector('.mw-live[data-panel=assigned]');

    // Match the v1 state priority without re-reading every vehicle or patient.
    function update() {
        const image = general?.querySelector('img')?.getAttribute('src') ?? '';
        const tone = progress?.classList.contains('mw-waiting') ? 'b'
            : units?.querySelector('tbody tr[data-mwa-group]') ? (missing?.hasAttribute('data-mw-notice') ? 'y' : 'g')
            : /_gelb\./u.test(image) ? 'y' : /_gruen\./u.test(image) ? 'g' : 'r';
        if (stage.dataset.tone === tone) return;
        stage.dataset.tone = tone;
        shape.setAttribute('d', symbols[tone]);
        state.replaceChildren(icon, t('simState.' + tone));
    }
    const observer = new MutationObserver(update);
    if (progress) observer.observe(progress, { attributeFilter: ['class'] });
    if (missing) observer.observe(missing, { attributeFilter: ['data-mw-notice'] });
    if (general) observer.observe(general, { childList: true, subtree: true, attributeFilter: ['src'] });
    if (units) observer.observe(units, { childList: true, subtree: true, attributeFilter: ['data-mwa-group'] });
    update();

    const stopRail = simRail(frame, left, t);
    return () => {
        observer.disconnect();
        stopRail();
        if (general) anchor.replaceWith(general);
        clearFacts();
        state.remove();
        delete stage.dataset.tone;
    };
}

export function simRail(frame: HTMLElement, left: HTMLElement, t: Text) {
    const doc = frame.ownerDocument;
    const preview = frame.closest('.lssr-mw-editor');
    left.id ||= preview ? 'mwe-sim-left' : 'mw-sim-left';
    const rail = Object.assign(doc.createElement('div'), { className: 'mw-sim-rail' });
    frame.prepend(rail);
    let active: HTMLButtonElement | undefined;
    let opener: HTMLButtonElement | undefined;
    // Observe the rail only while open. Its container can widen without a window resize.
    const resize = new ResizeObserver(entries => {
        if (!entries[0].contentRect.width) close();
    });
    const close = () => {
        resize.disconnect();
        active?.setAttribute('aria-expanded', 'false');
        active = undefined;
        left.removeAttribute('data-open');
    };
    const focusSection = (section: HTMLElement, activate: boolean) => {
        // Custom layouts can nest tab groups. Activate only our own tab buttons.
        let target = section;
        for (let view: HTMLElement | null = section; view && view !== left; view = view.parentElement) {
            if (!view.matches('[data-mw-path][role=tabpanel]')) continue;
            const tab = view.parentElement?.querySelector<HTMLButtonElement>(
                ':scope > .mw-tabbar > button[aria-controls="' + view.id + '"]');
            if (!tab) continue;
            if (activate && view.hidden) tab.click();
            if (view.hidden) target = tab.parentElement!.querySelector<HTMLElement>('[aria-selected=true]') ?? tab;
            else if (view === section) target = tab;
        }
        if (target === section && !section.hasAttribute('tabindex')) section.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'nearest' });
    };
    // Include shortcuts added by live counters. Resizing must not activate a different tab.
    const focusColumn = (event: FocusEvent) => {
        if (event.relatedTarget || rail.getClientRects().length || !left.getClientRects().length) return;
        const button = event.target;
        if (!(button instanceof HTMLButtonElement)) return;
        opener = button;
        const section = left.querySelector<HTMLElement>('.mw-panel[data-panel=' + button.dataset.rail + ']');
        focusSection(section ?? left, false);
    };
    for (const [panel, icon] of [['info', 'ⓘ'], ['missing', '✓'], ['help', '?'], ['care', '♟'], ['situation', '▥']]) {
        const section = left.querySelector<HTMLElement>('.mw-panel[data-panel=' + panel + ']');
        if (!section) continue;
        const button = Object.assign(doc.createElement('button'), { type: 'button', textContent: icon, title: t('panel.' + panel) });
        lineIcon(button);
        button.dataset.rail = panel;
        button.setAttribute('aria-label', button.title);
        button.setAttribute('aria-controls', left.id);
        button.setAttribute('aria-expanded', 'false');
        button.onclick = () => {
            const toggle = active !== button;
            close();
            if (!toggle) return;
            active = button;
            opener = button;
            button.setAttribute('aria-expanded', 'true');
            left.setAttribute('data-open', '');
            resize.observe(rail);
            focusSection(section, true);
        };
        rail.append(button);
    }
    // At the narrow breakpoint the browser blurs the hidden column without
    // choosing a new focus target. Keep the keyboard in the same part of the UI.
    const returnFocus = (event: FocusEvent) => {
        if (!event.relatedTarget && !left.getClientRects().length && rail.getClientRects().length) {
            const target = opener && rail.contains(opener) && !opener.hidden
                ? opener : rail.querySelector<HTMLButtonElement>('button:not([hidden]):enabled');
            target?.focus({ preventScroll: true });
        }
    };
    const boundary = preview ? frame : doc;
    const outside = (event: Event) => {
        if (active && event.target instanceof Node && !rail.contains(event.target) && !left.contains(event.target)) close();
    };
    const escape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || !active) return;
        event.preventDefault();
        event.stopPropagation();
        active.focus();
        close();
    };
    frame.addEventListener('keydown', escape);
    rail.addEventListener('focusout', focusColumn);
    left.addEventListener('focusout', returnFocus);
    boundary.addEventListener('pointerdown', outside);
    boundary.addEventListener('focusin', outside);
    return () => {
        resize.disconnect();
        rail.removeEventListener('focusout', focusColumn);
        left.removeEventListener('focusout', returnFocus);
        boundary.removeEventListener('pointerdown', outside);
        boundary.removeEventListener('focusin', outside);
        frame.removeEventListener('keydown', escape);
    };
}
