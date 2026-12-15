import type { Text } from './types.ts';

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
    const matched = doc.createElement('small');
    const total = doc.createElement('small');
    if (match && match.parentElement) {
        const label = match.parentElement;
        match.type = 'radio';
        match.name = 'mw-aao-filter';
        // Let the wrapping label announce both the name and its live count.
        match.removeAttribute('aria-label');
        match.checked = true;
        label.append(' ', matched);
        const all = doc.createElement('input');
        all.type = 'radio';
        all.name = match.name;
        all.dataset.filter = 'all';
        const other = doc.createElement('label');
        other.append(all, t('option.all'), ' ', total);
        tools.prepend(label, other);
    }
    const empty = Object.assign(doc.createElement('span'), { className: 'mw-aao-empty', hidden: true, textContent: t('option.noRules') });
    empty.setAttribute('role', 'status');
    group.before(empty);
    const counts = (event: Event) => {
        const detail = (event as CustomEvent<{ matching: number; total: number; shown: number }>).detail;
        if (matched.textContent !== String(detail.matching)) matched.textContent = String(detail.matching);
        if (total.textContent !== String(detail.total)) total.textContent = String(detail.total);
        empty.hidden = detail.shown > 0 || !detail.total;
    };
    body.addEventListener('mw-rule-counts', counts);
    tools.dispatchEvent(new Event('input'));
    return () => {
        body.removeEventListener('mw-rule-counts', counts);
        empty.remove();
    };
}

export const simAaoStyle = `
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
    margin-inline-start:auto; white-space:nowrap; min-width:max-content; font-size:11px; padding-inline:4px; }
#mw-area .mw-live[data-sim-mode][data-mw-folded] .mw-filters > button:not([aria-label]) { display:none; }
#mw-area .mw-live[data-sim-mode][data-mw-folded] .mw-filters > button[aria-label] { margin-inline-start:auto; }
#mw-area .mw-live[data-sim-mode][data-panel=aao] > [data-field=list] { padding:5px 9px; }
#mw-area .mw-live[data-sim-mode] #mission-aao-group > #mission_aao_no_category { order:-1; }
#mw-area .mw-live[data-sim-mode] #mission-aao-group .aao_btn {
    font-size:12px; font-weight:600; padding:3px 7px; min-height:26px; }
#mw-area .mw-live[data-sim-mode] #mission-aao-group .aao_btn > .label:has(.glyphicon) {
    display:inline-block; border-radius:50%; vertical-align:1px; min-width:0; width:7px; height:7px;
    padding:0; font-size:0; overflow:hidden; }
#mw-area .mw-live[data-sim-mode] #mission-aao-group .aao_btn > .label .glyphicon { font-size:0; }
#mw-area .mw-live[data-sim-mode] .mw-aao-empty { display:block; font-size:12px; color:var(--lssr-muted); }
`;
