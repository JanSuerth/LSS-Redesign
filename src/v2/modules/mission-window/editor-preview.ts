import { headerFacts, simColumns, simRail } from './sim-header.ts';
import { actionShortcut } from './action-row.ts';
import { previewElements, previewNode } from './editor-dom.ts';
import { lineIcon } from './icons.ts';
import { itemOf } from './editor-model.ts';
import type { Layout, Text } from './types.ts';

export function sampleHeader(header: HTMLElement, footer: HTMLElement, layout: Layout, scenario: string, t: Text) {
    const { element, button } = previewElements(header.ownerDocument);
    const scheduled = scenario === 'scheduled';
    const sim = !!layout.simMode;
    const tone = scheduled ? 'b' : scenario === 'small' ? 'r' : 'y';
    header.parentElement!.dataset.tone = tone;
    const general = previewNode(element('div'), 'mission_general_info');
    if (sim) general.append(element('div', 'mwe-mission-icon', '⚑'));
    general.append(previewNode(element('strong', '', t('editor.sampleCategory')), 'missionH1'));

    const progress = previewNode(element('div'), 'mission_progress_info');
    if (scheduled) {
        progress.classList.add('mw-waiting');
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
        progress.append(element('span', '', '06:24'));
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

    const quick = element('div', 'mw-quick');
    const item = itemOf(layout, 'actions');
    if (item && (item.quickPosition === 'header' || item.quickPosition === 'footer')) {
        for (const action of new Set(item.quick)) {
            const icon = actionShortcut(header.ownerDocument, item, action, t);
            icon.inert = true;
            icon.disabled = action === 'finish' && scenario === 'alliance';
            quick.append(icon);
        }
        if (quick.childElementCount) (item.quickPosition === 'header' ? header : footer).append(quick);
    }
    if (sim) {
        const state = element('div', 'mw-sim-state', t('simState.' + tone));
        const symbol = element('span', 'mw-symbol', scheduled ? '▣' : tone === 'r' ? '⊗' : '◷');
        symbol.setAttribute('aria-hidden', 'true');
        state.prepend(symbol);
        header.append(state);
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

export function previewSimLayout(tree: HTMLElement, general: HTMLElement, layout: Layout, t: Text) {
    const columns = simColumns(tree, layout, t);
    if (!columns) return;
    const { frame, left } = columns;
    left.querySelector('.mw-panel[data-panel=info]')?.prepend(general);
    const header = tree.closest('.mw-stage')?.querySelector<HTMLElement>('.mission_header_info');
    if (header) headerFacts(header, left, '1', t);

    return simRail(frame, left, t);
}
