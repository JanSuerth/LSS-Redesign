import type { Item, Text } from './types.ts';

const icons: Record<string, string> = { suggest: '✦', clear: '×', dispatch: '▶', next: '→', alliance: '↗', firstResponder: '⚡' };
const controls: Record<string, string> = {
    suggest: '[data-mw-action=suggest]', clear: '[data-mw-action=clear]', dispatch: '#alert_btn,#mission_alarm_btn',
    next: '.alert_next,#alert_next_btn', alliance: '.alert_next_alliance', firstResponder: '.lssr-first-responder > button',
};
// The game can provide both an alarm control and a fallback link. Illuminate only one.
const live = '#mw-area #container_navbar_alarm[data-mw-ready]';
const ready = `:is(${live} #alert_btn, ${live}:not(:has(#alert_btn:not([hidden],.hidden,:disabled))) #mission_alarm_btn):not(:disabled,.disabled,[aria-disabled=true],[hidden])`;
export const dispatchStyle = `
@property --mw-orbit { syntax:"<angle>"; inherits:true; initial-value:0deg; }
@keyframes mw-alarm-orbit { to { --mw-orbit:360deg; } }
.mw-stage {
    --mw-alarm:var(--lssr-warning); --mw-alarm-text:var(--lssr-on-warning);
    --mw-share:var(--lssr-success); --mw-share-text:var(--lssr-on-success);
    --mw-fr:var(--lssr-responder); --mw-fr-text:var(--lssr-on-responder); }
/* Bootstrap's light gold and green need dark foregrounds in both themes. */
body[data-lssr-skin=game] .mw-stage { --mw-share-text:var(--lssr-text); --mw-alarm-text:var(--lssr-text); }
body[data-lssr-skin=game].dark:not(.bright) .mw-stage { --mw-share-text:var(--lssr-page); --mw-alarm-text:var(--lssr-page); }
#mw-area #container_navbar_alarm :is(#alert_btn,#mission_alarm_btn,.alert_next,#alert_next_btn) {
    background:var(--mw-alarm); color:var(--mw-alarm-text); border-color:var(--mw-alarm); text-shadow:none; }
#mw-area #container_navbar_alarm :is(.alert_next,#alert_next_btn):not(.alert_next_alliance) {
    background:color-mix(in srgb,var(--mw-alarm) 20%,var(--lssr-surface)); color:var(--lssr-text); }
#mw-area #container_navbar_alarm .lssr-first-responder > button.btn.btn-default {
    background:var(--mw-fr); color:var(--mw-fr-text); border-color:var(--mw-fr); text-shadow:none; }
#mw-area #container_navbar_alarm .lssr-first-responder > button[aria-describedby] {
    box-shadow:inset 0 -4px var(--mw-share),inset 0 -5px var(--mw-fr-text); }
#mw-area #container_navbar_alarm #mission_alliance_share_btn:not(.btn) {
    padding:5px 8px; border-radius:var(--lssr-radius); text-decoration:none; }
#mw-area #container_navbar_alarm :is(.alert_next_alliance,#mission_alliance_share_btn),
.mw-stage .mission_header_info .mw-quick button[data-mw-action=share]:enabled,
.mw-stage :is(.mw-quick,.mw-action-list) button[data-mw-action=share]:enabled {
    background:var(--mw-share); color:var(--mw-share-text); border-color:var(--mw-share); text-shadow:none; }
#mw-area #container_navbar_alarm :is(#mission_alliance_share_btn,.btn):not(:disabled,.disabled,[aria-disabled=true],:focus-visible):hover {
    outline:1px solid currentColor; outline-offset:-3px; }
#mw-area #container_navbar_alarm .btn:focus-visible { outline:2px solid var(--lssr-text); outline-offset:2px; }
${ready} {
    position:relative; isolation:isolate; overflow:visible;
    box-shadow:0 0 7px color-mix(in srgb,var(--mw-alarm) 65%,transparent); }
${ready}::after {
    content:""; position:absolute; inset:-4px; padding:2px; border-radius:calc(var(--lssr-radius) + 3px);
    pointer-events:none; box-sizing:border-box; background:var(--mw-alarm);
    mask:linear-gradient(white 0 0) content-box,linear-gradient(white 0 0); mask-composite:exclude; }
@media (prefers-reduced-motion:no-preference) {
    ${ready} { animation:mw-alarm-orbit 6s linear infinite; }
    ${ready}::after {
        background:conic-gradient(from var(--mw-orbit), transparent 215deg, var(--mw-alarm) 335deg, var(--lssr-text) 359deg, transparent); }
}
#mw-area [data-mw-icon]::before { content:attr(data-mw-icon); font:600 14px/1 var(--lssr-font); margin-inline-end:3px; }
#mw-area [data-mw-icon][data-mw-short] { font-size:0; min-width:32px; min-height:30px; }
#mw-area [data-mw-short] > :not(.badge) { font-size:0; }
#mw-area [data-mw-short] .badge { font-size:12px; }
#mw-area [data-mw-short]::after { content:attr(data-mw-short); font:600 13px/1 var(--lssr-font); }
#mw-area .mw-fr-toggle { min-width:28px; }
#mw-area .mw-fr-toggle[aria-expanded=true] { outline:2px solid var(--lssr-primary); }
#mw-area .mw-selection details { flex:1 1 100%; }
#mw-area .mw-selection details > span { display:flex; justify-content:space-between; }
`;

// Preserve original button nodes, their handlers and their live count badges.
export function styleDispatch(doc: Document, body: HTMLElement, item: Item, t: Text) {
    const clean: (() => void)[] = [];
    for (const [key, selector] of Object.entries(controls)) {
        const style = item.buttonStyle === 'mixed' ? item.styles?.[key] ?? 'both' : item.buttonStyle;
        if (!style || style === 'text') continue;
        for (const node of body.querySelectorAll<HTMLElement>(selector)) {
            const attrs = ['title', 'aria-label', 'data-mw-icon', 'data-mw-short'].map(attr => [attr, node.getAttribute(attr)] as const);
            const share = key === 'firstResponder' && node.hasAttribute('aria-describedby');
            const name = node.getAttribute('aria-label') || node.title || node.textContent?.trim() || t('option.' + key);
            node.dataset.mwIcon = icons[key] + (share ? '↗' : '');
            if (style === 'icons' || (key === 'firstResponder' && item.buttonStyle === 'mixed')) {
                node.dataset.mwShort = style === 'icons' ? '' : 'FR';
                node.title = name;
                node.setAttribute('aria-label', name);
            }
            clean.push(() => {
                for (const [attr, value] of attrs) {
                    if (value === null) node.removeAttribute(attr);
                    else node.setAttribute(attr, value);
                }
            });
        }
    }
    const [main, share] = body.querySelectorAll<HTMLButtonElement>(controls.firstResponder);
    if (main && share && item.frMode && item.frMode !== 'separate') {
        const original = [main.hidden, share.hidden];
        main.hidden = item.frMode === 'share';
        share.hidden = item.frMode !== 'share';
        clean.push(() => { [main.hidden, share.hidden] = original; });
        if (item.frMode === 'split') {
            const toggle = Object.assign(doc.createElement('button'), { type: 'button', className: 'btn btn-default btn-sm mw-fr-toggle',
                title: t('option.share'), textContent: '▾', disabled: share.disabled });
            toggle.setAttribute('aria-label', toggle.title);
            toggle.setAttribute('aria-expanded', 'false');
            toggle.onclick = () => {
                share.hidden = !share.hidden;
                toggle.setAttribute('aria-expanded', String(!share.hidden));
            };
            toggle.onkeydown = event => {
                if (event.key === 'Escape' && !share.hidden) toggle.click();
            };
            main.after(toggle);
            clean.push(() => toggle.remove());
        }
    }
    return () => { for (const undo of clean.reverse()) undo(); };
}
