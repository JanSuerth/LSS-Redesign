import { wordsFor } from '../../core/words.ts';

const hidden = 'data-mw-notice-closed';
const stage = '#iframe-inside-container .mw-stage';
const strip = `${stage} > .mw-feedback`;
// Keep warnings and actionable messages in the normal, scrollable strip.
const overlay = `${strip}:has([data-mw-confirmation]):not(:has(.alert:not([data-mw-confirmation])))`;
export const stripStyle = `
${strip} { flex:none; max-height:25%; overflow:auto; background:var(--lssr-surface); color:var(--lssr-text); }
${strip} :is(#infoBox,#flash_insert_point) { margin:0; padding:0; width:auto; }
${strip} :is(#infoBox,#flash_insert_point) .alert {
    box-sizing:border-box; margin:0; padding:9px 40px 9px 36px;
    min-height:36px; border:0; border-inline-start:3px solid var(--note-tone,var(--lssr-info)); border-bottom:1px solid var(--lssr-line);
    background:color-mix(in srgb,var(--note-tone,var(--lssr-info)) 7%,var(--lssr-surface)); color:var(--lssr-text);
    font:500 13px/18px var(--lssr-font); position:relative !important; inset:auto; }
${strip} .alert::before { content:'i' / ''; position:absolute; inset:10px auto auto 10px; box-sizing:border-box;
    width:16px; height:16px; text-align:center; font:700 12px/14px var(--lssr-font); color:var(--note-tone,var(--lssr-info));
    border:1px solid currentColor; border-radius:50%; }
${strip} .alert.alert-success { --note-tone:var(--lssr-success); }
${strip} .alert.alert-success::before { content:'✓' / ''; }
${strip} .alert:is(.alert-danger,.alert-warning)::before { content:'!' / ''; }
${strip} .alert:is(.alert-danger,.alert-warning) { --note-tone:var(--lssr-error); }
${strip} .alert[${hidden}] { display:none !important; }
${strip} .alert > :is(.close,.mw-note-close) { position:absolute; inset:3px 4px auto auto; min-width:28px; min-height:28px;
    padding:3px; border:0; font:600 16px/1 var(--lssr-font); background:none; color:inherit; opacity:1; cursor:pointer; }
${strip} .mw-note-close::before { content:'×'; }
${strip} .alert > :is(.close,.mw-note-close):hover { background:var(--mw-tint); }
${strip} button:focus-visible { outline:2px solid var(--lssr-primary); outline-offset:-2px; }
${stage}[data-sim-mode] { position:relative; }
/* Reserve equal space on both sides so the layout controls remain usable. */
${stage}[data-sim-mode] > .mission_header_info > .mw-tools { anchor-name:--mw-tools; }
${overlay} {
    position:absolute; z-index:5; top:0; inset-inline:15%;
    inset-inline:max(15%,anchor-size(--mw-tools width,0px));
    background:transparent; border-radius:6px; }
${overlay} :is(#infoBox,#flash_insert_point) .alert {
    text-align:center; padding:10px 40px; border:0;
    background:color-mix(in srgb,var(--lssr-success) 20%,var(--lssr-surface)); }
@media (prefers-reduced-motion:no-preference) {
    ${strip} .alert[data-mw-running]::after { content:''; position:absolute; inset:auto 0 0; height:2px;
        background:var(--note-tone,var(--lssr-info)); transform-origin:left; animation:mw-note-run 5s linear forwards; }
    ${strip} .alert[data-mw-running=paused]::after { animation-play-state:paused; }
}
@keyframes mw-note-run { to { transform:scaleX(0); } }
`;

// Move the game's whole slot. Keep an anchor even when the game replaces the slot inside the strip.
export function dockFeedback(stage: HTMLElement, slots: string[]) {
    const doc = stage.ownerDocument;
    const strip = doc.createElement('div');
    strip.className = 'mw-feedback';
    // Establish the live region before the game inserts or replaces a message.
    strip.setAttribute('aria-live', 'polite');
    strip.setAttribute('aria-relevant', 'additions text');
    stage.querySelector(':scope > .mission_header_info')!.after(strip);
    const anchors = new Map<string, Comment>();
    const dock = (slot: HTMLElement) => {
        if (strip.contains(slot) || slot.closest('form') || stage.contains(slot)) return;
        const anchor = doc.createComment('feedback');
        anchors.get(slot.id)?.remove();
        anchors.set(slot.id, anchor);
        slot.before(anchor);
        strip.append(slot);
    };
    const restore = () => {
        for (const id of slots) {
            const anchor = anchors.get(id);
            if (!anchor) continue;
            const live = strip.querySelector('#' + id);
            if (live && anchor.isConnected) anchor.replaceWith(live);
            else anchor.remove();
        }
        strip.replaceWith(...strip.childNodes);
    };
    return { strip, dock, restore };
}

// Leave native dismissal handlers alone. Only plain messages without an action need a local close button.
export function decorate(slot: HTMLElement, interactive: string) {
    const doc = slot.ownerDocument;
    const close = wordsFor(doc, 'feedback')('close');
    const entries = new Map<Element, { live?: string; button?: HTMLButtonElement; priority?: string }>();
    function remove(node: Element) {
        const entry = entries.get(node);
        if (!entry) return;
        if (entry.live && node.getAttribute('aria-live') === entry.live) node.removeAttribute('aria-live');
        entry.button?.remove();
        node.removeAttribute(hidden);
        node.removeAttribute('data-mw-confirmation');
        entries.delete(node);
    }
    function update(node: Element, changed: boolean) {
        if (!slot.contains(node) || !node.matches('.alert') || !node.textContent?.trim()) return remove(node);
        const entry = entries.get(node) ?? {};
        entries.set(node, entry);
        const priority = node.matches('.alert-danger,.alert-warning') ? 'assertive' : 'polite';
        if (entry.priority !== priority) changed = true;
        entry.priority = priority;
        // Normal messages inherit the strip's live region. Respect any role set by the game.
        if (entry.live && (priority === 'polite' || node.hasAttribute('role'))) {
            if (node.getAttribute('aria-live') === entry.live) node.removeAttribute('aria-live');
            delete entry.live;
        }
        if (priority === 'assertive' && !node.hasAttribute('role') && !node.hasAttribute('aria-live')) {
            node.setAttribute('aria-live', priority);
            entry.live = priority;
        }
        const controls = node.matches(interactive) || [...node.querySelectorAll(interactive)].some(el => el !== entry.button);
        if (changed || controls) node.removeAttribute(hidden);
        if (controls) {
            entry.button?.remove();
            entry.button = undefined;
        } else if (!entry.button?.isConnected) {
            const button = doc.createElement('button');
            button.type = 'button';
            button.className = 'mw-note-close';
            button.setAttribute('aria-label', close);
            button.onclick = () => {
                node.setAttribute(hidden, '');
                const tab = doc.querySelector<HTMLElement>('.mw-sim-frame > .mw-tabs > .mw-tabbar [aria-selected=true]');
                (tab ?? doc.getElementById('mw-edit'))?.focus({ preventScroll: true });
            };
            entry.button = button;
            node.append(button);
        }
    }
    return {
        update,
        has(node: Element) { return entries.has(node); },
        prune() { for (const node of entries.keys()) if (!slot.contains(node)) remove(node); },
        stop() { for (const node of entries.keys()) remove(node); },
    };
}
