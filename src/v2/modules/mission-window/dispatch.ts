import type { Item, Text } from './types.ts';

const icons: Record<string, string> = { suggest: '✦', clear: '×', dispatch: '▶', next: '▶▏', alliance: '↗', firstResponder: '⚡' };
const controls: Record<string, string> = {
    suggest: '[data-mw-action=suggest]', clear: '[data-mw-action=clear]', dispatch: '#alert_btn,#mission_alarm_btn',
    next: '.alert_next,#alert_next_btn', alliance: '.alert_next_alliance', firstResponder: '.lssr-first-responder > button',
};
export const dispatchStyle = `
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
