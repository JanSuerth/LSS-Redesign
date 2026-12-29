import { logMentions } from './log-mentions.ts';
import { keyHints } from './key-hints.ts';
import { mountSituation } from './situation.ts';
import { missionWindowCss } from './styles.ts';
import { simAao } from './sim-aao.ts';
import { simHeader } from './sim-header.ts';
import { lineIcon } from './icons.ts';
import { missionClock } from './clock.ts';
import { squareStatuses } from './native-view.ts';
import { indicators } from './indicators.ts';
import { styleDispatch } from './dispatch.ts';
import type { Module } from '../../core/modules.ts';
import { storeFor, type Store } from '../../core/storage.ts';
import { wordsFor } from '../../core/words.ts';
import { itemOf } from './editor-model.ts';
import { openEditor } from './editor.ts';
import { nativePanels } from './native.ts';
import { activate, activeLayout, layouts, presets, presetsKey, saveDraft } from './presets.ts';
import { renderTree } from './tree.ts';
import { missionSettings, originalKey } from './settings.ts';
import { mountReplies } from './replies.ts';
import { mountCatalog } from './catalog.ts';
import { mountActions } from './actions.ts';
import type { Edit, Layout, Item, Text } from './types.ts';
import { filters, revealVehicles } from './filters.ts';
import { mountPeople } from './people.ts';

function editor(doc: Document, store: Store, t: Text): Edit {
    return (layout, duplicate = false) => {
        if (doc.querySelector('dialog.lssr-mw-editor[open]')) return;
        const initial: Layout = layout ?? { id: '', name: '', navigation: 'footer', root: { kind: 'column', children: [] } };
        const direct = !!layout && !duplicate;
        const copy = structuredClone(initial);
        const rules = itemOf(copy, 'aao');
        if (direct && rules?.view === 'compact') {
            const saved = store.get('mission.aaoExpanded.' + copy.id);
            rules.aaoExpanded = typeof saved === 'boolean' ? saved : rules.aaoExpanded ?? false;
        }
        openEditor(doc, copy, t, (draft, quick) => {
            // A second tab may have changed or deleted this layout while the editor held a private copy.
            const personal = direct && initial.id.startsWith('own-');
            const changed = personal && JSON.stringify(presets(store).personal.find(item => item.id === initial.id)) !== JSON.stringify(initial);
            if (changed && !doc.defaultView?.confirm(t('settings.saveConflict'))) return false;
            if (!saveDraft(doc, store, t, draft, duplicate || changed, quick || changed)) return false;
            const expanded = itemOf(draft, 'aao')?.aaoExpanded;
            if (direct && expanded !== undefined) store.set('mission.aaoExpanded.' + activeLayout(store, t).id, expanded);
            doc.dispatchEvent(new Event('mw-change'));
            return true;
        }, () => {}, direct);
    };
}

export function layoutSettings(doc: Document, store: Store) {
    const t = wordsFor(doc, 'missionWindow');
    return missionSettings(doc, store, t, editor(doc, store, t));
}

function start(doc: Document) {
    const host = doc.getElementById('iframe-inside-container');
    const header = doc.querySelector<HTMLElement>('.mission_header_info');
    if (!host || !header || !doc.getElementById('missionH1') || !doc.getElementById('mission-form')) return;
    const store = storeFor(doc.location.hostname);
    const t = wordsFor(doc, 'missionWindow');
    const close = doc.querySelector('.lssr-frame-bar .lssr-bar-close');
    const switchOriginal = (original: boolean) => {
        if (!doc.defaultView?.confirm(t(original ? 'confirmOriginal' : 'confirmRedesigned'))) return false;
        store.set(originalKey, original);
        doc.location.reload();
        return true;
    };
    if (store.get(originalKey) === true) {
        const back = Object.assign(doc.createElement('button'), {
            type: 'button',
            className: 'btn btn-default btn-sm',
            textContent: t('returnToLayout'),
        });
        back.addEventListener('click', () => switchOriginal(false));
        if (close) close.before(back);
        else header.append(back);
        return;
    }
    const edit = editor(doc, store, t);
    const layout = Object.assign(doc.createElement('select'), { id: 'mw-layout', title: t('choose') });
    layout.setAttribute('aria-label', t('choose'));
    const pencil = Object.assign(doc.createElement('button'), { type: 'button', id: 'mw-edit', title: t('edit'), textContent: '✎' });
    pencil.setAttribute('aria-label', t('edit'));
    const tools = Object.assign(doc.createElement('div'), { className: 'mw-tools' });
    lineIcon(pencil);
    pencil.append(Object.assign(doc.createElement('span'), { textContent: t('edit') }));
    tools.append(layout, pencil);
    if (close) close.before(tools);
    else header.append(tools);
    const style = Object.assign(doc.createElement('style'), { id: 'mw-style', textContent: missionWindowCss });
    doc.head.append(style);
    const navigation = Object.assign(doc.createElement('div'), { className: 'mw-navigation' });
    for (const id of ['mission_previous_mission_btn', 'mission_next_mission_btn']) {
        const node = doc.getElementById(id);
        const direction = id.includes('previous') ? 'previous' : 'next';
        if (!node) continue;
        // Some editions delegate navigation to the alarm bar. Leave such controls
        // inside their native parent and forward one deliberate navigation press.
        const bar = node.closest('#container_navbar_alarm');
        if (bar) {
            const arrow = Object.assign(doc.createElement('button'), { type: 'button', className: 'btn btn-default btn-sm' });
            arrow.dataset.mwNav = direction;
            // v1's header: a caret, a short label for the next mission, and the count the game prints in its own button.
            const short = Object.assign(doc.createElement('span'), { className: 'mw-nav-label', textContent: t(direction + 'Short') });
            const count = Object.assign(doc.createElement('span'), { className: 'mw-nav-count' });
            arrow.append(short, count);
            const target = () => bar.querySelector<HTMLElement>('#' + id);
            let current: HTMLElement | null = null;
            const syncCount = () => { count.textContent = current?.textContent?.match(/\d+/u)?.[0] ?? ''; };
            const counter = new MutationObserver(syncCount);
            const bind = () => {
                const link = target();
                if (link === current) return;
                counter.disconnect();
                current = link;
                arrow.hidden = !link;
                if (!link) return;
                link.classList.add('mw-original-nav');
                link.dataset.mwNav = direction;
                // Let the translated label and live count form the accessible name, even at narrow widths.
                const text = link.textContent?.trim();
                arrow.title = link.getAttribute('aria-label') || link.title || (text && !/\d/u.test(text) ? text : t(direction));
                syncCount();
                counter.observe(link, { childList: true, characterData: true, subtree: true });
            };
            bind();
            new MutationObserver(bind).observe(bar, { childList: true, subtree: true });
            arrow.addEventListener('click', event => {
                const link = target();
                if (event.isTrusted && !event.defaultPrevented && link && !link.matches(':disabled,.disabled,[aria-disabled=true]')) link.click();
            });
            navigation.append(arrow);
            continue;
        }
        if (node instanceof HTMLButtonElement && node.form?.id) node.setAttribute('form', node.form.id);
        navigation.append(node);
    }
    // The game may swap its navigation links for fresh ones; mark every native link for the short label.
    const markNavigation = () => {
        for (const link of navigation.querySelectorAll<HTMLElement>('#mission_previous_mission_btn, #mission_next_mission_btn')) {
            const direction = link.id.includes('previous') ? 'previous' : 'next';
            if (link.dataset.mwLabel) continue;
            link.dataset.mwNav = direction;
            link.dataset.mwLabel = t(direction + 'Short');
        }
    };
    markNavigation();
    new MutationObserver(markNavigation).observe(navigation, { childList: true });
    missionClock(doc, t);
    const area = Object.assign(doc.createElement('div'), { id: 'mw-area' });
    // Reserve the first viewport for the mission. Unmapped game/extension blocks
    // stay reachable below it without subtracting their height from the grid.
    const stage = Object.assign(doc.createElement('div'), { className: 'mw-stage' });
    let teardown: (() => void) | undefined;
    let mounted = '';
    const render = () => {
        const current = activeLayout(store, t);
        layout.replaceChildren(...layouts(store, t).map(({ id, name }) =>
            Object.assign(doc.createElement('option'), { value: id, textContent: name, selected: current.id === id })));
        layout.append(Object.assign(doc.createElement('option'), { value: 'original', textContent: t('original') }));
        const signature = JSON.stringify(current);
        if (mounted === signature) return;
        if (!stage.isConnected) {
            header.before(stage);
            stage.append(header, area);
            host.classList.add('mw-host');
        }
        teardown?.();
        stage.toggleAttribute('data-sim-mode', !!current.simMode);
        area.replaceChildren();
        const native = nativePanels(doc, t);
        const cleanup: (() => void)[] = [native.restore];
        teardown = () => { for (const undo of cleanup.reverse()) undo(); };
        try {
            const catalog: { item: Item; body: HTMLElement }[] = [];
            const afterMount: (() => void)[] = [];
            const tree = renderTree(doc, current.root, t, item => {
                const body = native.content(item);
                body.toggleAttribute('data-sim-mode', !!item.simMode);
                if (item.simMode && item.panel === 'aao') afterMount.push(() => cleanup.push(simAao(body, t)));
                if (body.dataset.status === 'square' && (item.panel === 'vehicles' || item.panel === 'assigned')) {
                    afterMount.push(() => cleanup.push(squareStatuses(body)));
                }
                if (['info', 'help', 'requirements'].includes(item.panel)) catalog.push({ item, body });
                if (item.panel === 'dispatch') cleanup.push(styleDispatch(doc, body, item, t));
                if (item.panel === 'vehicles') afterMount.push(() => cleanup.push(revealVehicles(body)));
                if (item.panel === 'situation') afterMount.push(() => cleanup.push(mountSituation(body, t)));
                if (item.panel === 'actions') afterMount.push(() => cleanup.push(mountActions(doc, body, item, t, header, footer)));
                if (item.panel === 'aao' || item.panel === 'vehicles') cleanup.push(filters(doc, body, item, t, store, current.id));
                if (item.panel === 'patients' || item.panel === 'care' || item.panel === 'prisoners') {
                    cleanup.push(native.observePeople(body, item, () => mountPeople(doc, body, item, t)));
                }
                if (item.panel === 'log') {
                    cleanup.push(mountReplies(doc, store, body, item, t));
                    if (current.simMode || item.view === 'table') cleanup.push(logMentions(body, t, !!current.simMode));
                }
                return body;
            }, false, current.id);
            cleanup.push(() => tree.dispose());
            area.append(tree);
            if (current.navigation === 'footer') area.append(navigation);
            else header.append(navigation);
            const footer = current.navigation === 'footer' ? navigation : Object.assign(doc.createElement('div'), { className: 'mw-navigation' });
            if (footer !== navigation) area.append(footer);
            cleanup.push(mountCatalog(doc, catalog, t));
            for (const mount of afterMount) mount();
            if (current.simMode) {
                cleanup.push(simHeader(doc, header, tree, current, t));
                cleanup.push(keyHints(doc, tree, t));
            }
            cleanup.push(indicators(doc, tree, t));
            mounted = signature;
        } catch (error) {
            teardown();
            teardown = undefined;
            mounted = '';
            area.replaceChildren();
            header.append(navigation);
            stage.replaceWith(header);
            host.classList.remove('mw-host');
            throw error;
        }
    };
    layout.addEventListener('change', () => {
        if (layout.value === 'original') {
            if (!switchOriginal(true)) layout.value = activeLayout(store, t).id;
            return;
        }
        activate(store, layout.value);
        render();
    });
    pencil.addEventListener('click', () => edit(activeLayout(store, t)));
    doc.addEventListener('mw-change', render);
    store.watch(presetsKey, render);
    render();
}

export const missionWindow: Module = {
    id: 'missionWindow',
    options: [{ key: originalKey, type: 'boolean', fallback: false }],
    pages: ['mission'],
    start: ({ document }) => start(document),
};
