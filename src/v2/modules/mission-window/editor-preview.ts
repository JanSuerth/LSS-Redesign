import { previewElements, previewNode } from './editor-dom.ts';
import { lineIcon } from './icons.ts';
import { dockPicked } from './sim-fleet.ts';
import type { Layout, Text } from './types.ts';

export function sampleHeader(header: HTMLElement, footer: HTMLElement, layout: Layout, scenario: string, t: Text) {
    const { element, button } = previewElements(header.ownerDocument);
    const scheduled = scenario === 'scheduled';
    const sim = layout.id === 'sim';
    const tone = scheduled ? 'b' : scenario === 'small' ? 'r' : 'y';
    header.parentElement!.dataset.tone = tone;
    const general = previewNode(element('div'), 'mission_general_info');
    if (sim) general.append(element('div', 'mwe-mission-icon', '⚑'));
    general.append(previewNode(element('strong', '', t('editor.sampleCategory')), 'missionH1'));

    const progress = previewNode(element('div'), 'mission_progress_info');
    if (scheduled) {
        progress.append(element('span', 'mw-planned', t('editor.start')));
    } else {
        const track = element('div', 'mission_header_info_progress');
        track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-label', t('editor.preview'));
        track.setAttribute('aria-valuenow', '75');
        const bar = element('div', 'progress');
        const fill = element('div', 'progress-bar');
        fill.style.width = '75%';
        bar.append(fill);
        track.append(bar);
        progress.append(track);
        if (!sim) progress.append('06:24');
    }

    const navigation = element('div', 'mw-navigation');
    for (const direction of ['previous', 'next']) {
        const arrow = button('');
        arrow.dataset.mwNav = direction;
        arrow.append(element('span', 'mw-nav-label', t(direction + 'Short')));
        if (direction === 'next') arrow.append(element('span', 'mw-nav-count', '3'));
        navigation.append(arrow);
    }
    header.replaceChildren(general, progress);
    footer.replaceChildren();
    if (layout.navigation === 'header') header.append(navigation);
    else footer.append(...navigation.children);

    if (sim) {
        const quick = element('div', 'mw-quick');
        const actions = layout.root.kind === 'row' ? layout.root.children[1] : undefined;
        const item = actions?.kind === 'tabs' ? actions.children.find(child => child.kind === 'panel' && child.panel === 'actions') : undefined;
        if (item?.kind === 'panel') {
            for (const [action, glyph] of [['reload', '↻'], ['help', '?'], ['share', '↗'], ['recall', '↶']]) {
                if (item.quickPosition !== 'header' || !item.quick?.includes(action)) continue;
                const icon = button(glyph, '');
                icon.dataset.mwAction = action;
                icon.title = t('option.' + action);
                lineIcon(icon);
                quick.append(icon);
            }
        }
        const state = element('div', 'mw-sim-state', t('simState.' + tone));
        const symbol = element('span', '', scheduled ? '▣' : tone === 'r' ? '⊗' : '◷');
        symbol.setAttribute('aria-hidden', 'true');
        state.prepend(symbol);
        header.append(quick, state);
    }
    const tools = element('div', 'mw-tools');
    const preset = Object.assign(element('select'), { inert: true });
    preset.append(element('option', '', layout.name));
    const edit = button('✎', '');
    lineIcon(edit);
    tools.append(preset, edit);
    header.append(tools);
    return general;
}

export function previewSimLayout(tree: HTMLElement, general: HTMLElement, t: Text) {
    const doc = tree.ownerDocument;
    const { element } = previewElements(doc);
    const frame = tree.querySelector<HTMLElement>('[data-mw-path=""][data-kind=row]');
    const left = frame?.querySelector<HTMLElement>('[data-mw-path="0"][data-kind=column]');
    if (!frame || !left) return;
    frame.classList.add('mw-sim-frame');
    left.classList.add('mw-sim-left');
    left.querySelector('.mw-panel[data-panel=info]')?.prepend(general);
    dockPicked(tree);

    const rail = element('div', 'mw-sim-rail');
    let active: HTMLButtonElement | undefined;
    function close() {
        active?.setAttribute('aria-expanded', 'false');
        active = undefined;
        left!.removeAttribute('data-open');
    }
    for (const [panel, icon] of [['info', 'ⓘ'], ['missing', '✓'], ['help', '?'], ['care', '♟'], ['situation', '▥']]) {
        const target = left.querySelector<HTMLElement>('.mw-panel[data-panel=' + panel + ']');
        if (!target) continue;
        const control = Object.assign(element('button', '', icon), { type: 'button', title: t('panel.' + panel) });
        lineIcon(control);
        control.setAttribute('aria-label', control.title);
        control.setAttribute('aria-expanded', 'false');
        control.onclick = () => {
            const toggle = active !== control;
            close();
            if (!toggle) return;
            active = control;
            control.setAttribute('aria-expanded', 'true');
            left.setAttribute('data-open', '');
            (target.closest('.mw-tabs') ?? target).scrollIntoView({ block: 'nearest' });
        };
        rail.append(control);
    }
    frame.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !active) return;
        event.preventDefault();
        event.stopPropagation();
        active.focus();
        close();
    });
    frame.addEventListener('pointerdown', event => {
        if (event.target instanceof Node && !rail.contains(event.target) && !left.contains(event.target)) close();
    });
    frame.prepend(rail);
}

export function sampleTabCounts(tree: HTMLElement) {
    const { element } = previewElements(tree.ownerDocument);
    for (const tab of tree.querySelectorAll('button[data-mw-tab]')) {
        const panel = tree.querySelector('#' + tab.getAttribute('aria-controls'));
        for (const [key, selector] of [
            ['requests', 'tr[data-mwa-group=requests]'],
            ['available', '.mw-live[data-sim-mode] .vehicle_checkbox'],
            ['patients', '.mission_patient'],
        ]) {
            const n = panel?.querySelectorAll(selector).length;
            if (!n) continue;
            const badge = element('span', 'mw-counter', ' ' + n);
            badge.dataset.counter = key;
            badge.setAttribute('aria-hidden', 'true');
            tab.append(badge);
        }
        const label = tab.getAttribute('title') ?? '';
        const badges = [...tab.querySelectorAll('.mw-counter')];
        tab.setAttribute('aria-label', label + badges.map(badge => badge.textContent).join(''));
    }
}
