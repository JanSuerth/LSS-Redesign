import { editionOf, type Store } from '../../core/storage.ts';
import { featureOn } from '../../core/modules.ts';
import { positions } from './editor-model.ts';
import { sample } from './editor-samples.ts';
import { activate, askName, layouts, maxImportBytes, nameConflict, parseLayout, presets, presetsKey, putLayout, serializeLayout } from './presets.ts';
import type { Edit, Layout, Text, Tree } from './types.ts';

export const originalKey = 'mission.original';

const css = `
.mw-settings { margin-top: 16px; }
.mw-settings .mw-original > label { min-height: 24px; }
.mw-settings [hidden] { display: none !important; }
.mw-settings .mw-buttons { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
.mw-settings .mw-toolbar { justify-content: space-between; margin-bottom: 8px; }
.mw-settings .mw-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(184px, 100%), 1fr)); gap: 8px; align-items: start; }
.mw-settings .mw-cards.mw-list { grid-template-columns: minmax(0, 1fr); gap: 4px; }
.mw-settings .mw-card { padding: 7px; background: var(--lssr-surface-2); border: 1px solid var(--lssr-line); border-radius: var(--lssr-radius); }
.mw-settings .mw-card[data-active] { border-color: var(--lssr-primary); }
#lssr-window .mw-card .mw-actions > button { padding-inline: 4px; min-width: 24px; }
.mw-settings .mw-card .mw-actions { gap: 5px; }
.mw-settings .mw-card .mw-actions > :first-child { flex: 1 1 auto; }
.mw-settings .mw-description { font-size:12px; line-height:1.35; min-height:2.7em; margin:4px 0 8px; }
.mw-settings .mw-card > strong { display: block; overflow-wrap: anywhere; margin-bottom: 4px; }
.mw-settings .mw-list .mw-card { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.mw-settings .mw-list .mw-card > strong { flex: 1 1 90px; margin-bottom: 0; }
.mw-settings .mw-extra { flex-basis: 100%; margin-top: 6px; }
.mw-settings .mw-sheet { background: var(--lssr-surface-2); border: 1px solid var(--lssr-field); padding: 8px; margin-bottom: 8px; }
.mw-settings .mw-sheet :is(input,textarea) { width: 100%; min-width: 0; max-width: 100%; margin: 6px 0; }
.mw-settings .mw-sheet textarea { height: 68px; resize: vertical; font: 12px monospace; overflow-wrap: anywhere; }
.mw-settings .mw-message:not(:empty) { padding: 4px 0 8px; overflow-wrap: anywhere; }
.mw-settings .mw-preview { background: var(--lssr-surface); border: 1px solid var(--lssr-line); width: 100%; height: 130px; padding: 3px;
  margin-bottom: 6px; display: flex; cursor: pointer; color: var(--lssr-text); }
.mw-settings .mw-preview:hover { border-color: var(--lssr-primary); }
.mw-settings .mw-preview span { display: flex; min-width: 0; min-height: 0; gap: 2px; overflow: hidden; flex: 1 1 0; }
.mw-settings .mw-preview .mw-sample { container-type: size; flex-direction: column; font-size: 8px; text-align: left; white-space: nowrap; padding: 1px 3px;
  line-height: 11px; background: var(--lssr-surface-2); box-shadow: inset 0 2px var(--lssr-field); }
.mw-settings .mw-sample > small { font-size: 7px; line-height: 9px; color: var(--lssr-text); overflow: hidden; }
@container (height < 22px) { .mw-settings .mw-sample > small { display: none; } }
.mw-settings .mw-buttons button[aria-pressed=true] { box-shadow: inset 0 -3px var(--lssr-primary); }
.mw-settings .mw-sheet :is(strong,p) { overflow-wrap: anywhere; }
.mw-settings .mw-preview .mw-dispatch { background: var(--lssr-primary); color: var(--lssr-on-primary); }
.mw-settings .mw-preview .mw-tabstrip { flex: 0 0 6px; gap: 2px; }
.mw-settings .mw-preview .mw-tabstrip > span { background: var(--lssr-line); }
.mw-settings .mw-preview .mw-tabstrip > span:first-child { background: var(--lssr-primary); }
`;

/** Small, inert diagram of the first tab of each stack. Never mounts a game panel. */
function miniature(doc: Document, node: Tree, t: Text): HTMLElement {
    const box = doc.createElement('span');
    if (node.kind === 'panel') {
        box.className = 'mw-sample mw-' + node.panel;
        box.textContent = t('panel.' + node.panel);
        if (node.panel !== 'dispatch') {
            const lines = sample(doc, node, 'full', t).children;
            const data = doc.createElement('small');
            for (const line of [...lines].slice(0, 3)) {
                if (line.tagName !== 'DETAILS') data.append(line.textContent ?? '', doc.createElement('br'));
            }
            box.append(data);
        }
        return box;
    }
    if (node.kind === 'tabs') {
        const tabs = doc.createElement('span');
        tabs.className = 'mw-tabstrip';
        const vertical = node.edge === 'right' || node.edge === 'left';
        const reverse = node.edge === 'bottom' || node.edge === 'right';
        box.style.flexDirection = (vertical ? 'row' : 'column') + (reverse ? '-reverse' : '');
        tabs.style.flexDirection = vertical ? 'column' : 'row';
        for (const _ of node.children) tabs.append(doc.createElement('span'));
        box.append(tabs);
        if (node.children.length) box.append(miniature(doc, node.children[0], t));
        return box;
    }
    box.style.flexDirection = node.kind;
    for (const [index, child] of node.children.entries()) {
        const pane = miniature(doc, child, t);
        const size = node.sizes?.[index];
        if (size === 'auto') pane.style.flex = node.kind === 'column' ? '0 1 14px' : '0 1 55px';
        if (size?.endsWith('%')) pane.style.flex = '0 1 ' + size;
        if (size?.endsWith('fr')) pane.style.flexGrow = String(parseFloat(size));
        if (size?.endsWith('px')) pane.style.flex = '0 1 ' + (parseFloat(size) / 7) + 'px';
        box.append(pane);
    }
    return box;
}

export function missionSettings(doc: Document, store: Store, t: Text, edit: Edit): HTMLElement {
    const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', textContent = '') =>
        Object.assign(doc.createElement(tag), { className, textContent });
    const button = (text: string, press: () => void, primary = false) => {
        const el = make('button', 'btn btn-xs ' + (primary ? 'btn-primary' : 'btn-default'), text);
        el.type = 'button';
        el.addEventListener('click', press);
        return el;
    };
    const label = (key: string) => t('settings.' + key);
    const edition = editionOf(doc.location.hostname);
    const root = make('section', 'mw-settings');
    root.setAttribute('aria-label', label('title'));
    const originalChoice = make('div', 'lssr-choice mw-original');
    const originalLabel = make('label');
    const original = make('input');
    original.type = 'checkbox';
    const originalHint = make('p', 'lssr-hint', label('originalHint'));
    originalHint.id = 'lssr-mw-original-hint';
    original.setAttribute('aria-describedby', originalHint.id);
    original.checked = store.get(originalKey) === true;
    store.watch(originalKey, value => { original.checked = value === true; });
    original.addEventListener('change', () => store.set(originalKey, original.checked));
    originalLabel.append(original, doc.createTextNode(label('original')));
    originalChoice.append(originalLabel, originalHint);
    const toolbar = make('div', 'mw-buttons mw-toolbar');
    const views = make('div', 'mw-buttons');
    const operations = make('div', 'mw-buttons');
    const cards = make('div', 'mw-cards');
    // Settings is constructed at overview startup. Draw samples only when their tiles enter view.
    const previews = new WeakMap<Element, Tree>();
    const observer = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
            const tree = previews.get(target);
            if (!tree || !isIntersecting || !target.isConnected) continue;
            const content = miniature(doc, tree, t);
            content.setAttribute('aria-hidden', 'true');
            target.replaceChildren(content);
            observer.unobserve(target);
        }
    });
    const message = make('div', 'mw-message');
    message.setAttribute('aria-live', 'polite');
    const sheet = make('div', 'mw-sheet');
    sheet.hidden = true;
    root.append(make('style', '', css), make('h3', '', label('title')), originalChoice, toolbar, message, sheet, cards);
    toolbar.append(operations, views);
    const changed = () => doc.dispatchEvent(new Event('mw-change'));
    const display = (list: boolean) => {
        store.set(presetsKey, { ...presets(store), list });
        refresh();
    };
    const tiles = button(label('tiles'), () => display(false));
    const list = button(label('list'), () => display(true));
    views.append(tiles, list);

    let sheetOpener: HTMLElement | null = null;
    const showSheet = () => {
        message.textContent = '';
        sheetOpener = doc.activeElement as HTMLElement | null;
        sheet.hidden = false;
    };
    const closeSheet = () => {
        sheet.hidden = true;
        sheet.replaceChildren();
        sheetOpener?.focus();
        sheetOpener = null;
    };
    const codeBox = () => {
        const area = make('textarea', 'form-control');
        area.setAttribute('aria-label', label('code'));
        area.placeholder = label('code');
        area.maxLength = maxImportBytes;
        area.spellcheck = false;
        return area;
    };
    function share(layout: Layout) {
        const data = serializeLayout(layout, edition);
        if (!data) {
            message.textContent = label('invalid');
            return;
        }
        const code = codeBox();
        code.readOnly = true;
        code.value = data.code;
        const buttons = make('div', 'mw-buttons');
        buttons.append(button(label('copy'), async () => {
            code.select();
            try {
                await doc.defaultView!.navigator.clipboard.writeText(code.value);
                message.textContent = label('copied');
            } catch {
                message.textContent = label('manual');
            }
        }), button(label('download'), () => {
            const link = make('a');
            link.href = URL.createObjectURL(new Blob([data.json], { type: 'application/json' }));
            link.download = 'lssr-mission-layout.json';
            doc.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(link.href), 0);
        }), button(label('close'), closeSheet));
        sheet.replaceChildren(make('strong', '', t('settings.share', { name: layout.name })), code, buttons);
        showSheet();
        code.focus();
        code.select();
    }

    // Layouts are portable. Feature switches belong to the destination edition and
    // are intentionally neither imported nor enabled by loading a layout.
    function editionNotice(layout: Layout) {
        const disabled = new Set<string>();
        function check(feature: string, labelKey = feature) {
            if (!featureOn(store, feature)) disabled.add(t(labelKey));
        }
        for (const { node } of positions(layout.root)) {
            if (node.kind !== 'panel') continue;
            if (node.panel === 'dispatch') {
                check('firstResponder', 'option.firstResponder');
                check('clearSelection');
                check('vehicleSuggestion');
            }
            if ((node.panel === 'patients' || node.panel === 'care') && node.peopleSuggestions?.length !== 0) check('vehicleSuggestion');
            if (node.panel === 'log' && !node.hideTemplates && !node.hidden?.includes('reply')) check('replyTemplates');
        }
        return ' ' + label('edition') + (disabled.size ? ' ' + t('settings.disabledFeatures', { names: [...disabled].join(', ') }) : '');
    }

    function receive() {
        const code = codeBox();
        const file = make('input');
        file.type = 'file';
        file.accept = '.json,application/json';
        file.setAttribute('aria-label', label('file'));
        const buttons = make('div', 'mw-buttons');
        const cancel = button(t('cancel'), closeSheet);
        const importText = (text: string) => {
            const data = parseLayout(text);
            if (!data) {
                message.textContent = label('invalid');
                return;
            }
            const { layout } = data;
            const collision = nameConflict(store, t, layout.name);
            const finish = (id: string, name: string) => {
                if (!putLayout(doc, store, t, { ...layout, id, name }, false)) return;
                closeSheet();
                changed();
                message.textContent = t('settings.imported', { name }) + (data.edition !== edition ? editionNotice(layout) : '');
            };
            if (!collision) {
                finish('', layout.name);
                return;
            }
            const actions = make('div', 'mw-buttons');
            actions.append(button(label('rename'), () => {
                const name = askName(doc, store, t, t('settings.copyName', { name: layout.name }));
                if (name) finish('', name);
            }));
            if (presets(store).personal.some(item => item.id === collision.id)) {
                actions.append(button(label('overwrite'), () => finish(collision.id, collision.name)));
            }
            actions.append(cancel);
            sheet.replaceChildren(make('p', '', t('settings.conflict', { name: collision.name })), actions);
            actions.querySelector('button')?.focus();
        };
        file.addEventListener('change', async () => {
            const chosen = file.files?.[0];
            file.value = '';
            if (!chosen) return;
            if (chosen.size > maxImportBytes) {
                message.textContent = label('invalid');
                return;
            }
            try {
                const content = await chosen.text();
                if (sheet.contains(file)) importText(content);
            } catch {
                message.textContent = label('invalid');
            }
        });
        buttons.append(button(label('importCode'), () => importText(code.value), true), cancel);
        sheet.replaceChildren(make('strong', '', label('importHint')), file, code, buttons);
        showSheet();
        code.focus();
    }
    operations.append(button(label('new'), () => edit(null), true), button(label('import'), receive));

    function refresh() {
        const state = presets(store);
        const ordered = layouts(store, t);
        observer.disconnect();
        cards.replaceChildren();
        tiles.setAttribute('aria-pressed', String(!state.list));
        list.setAttribute('aria-pressed', String(state.list));
        cards.classList.toggle('mw-list', state.list);
        for (const [index, item] of ordered.entries()) {
            const { id, name } = item;
            const current = id === state.active;
            const card = make('div', 'mw-card');
            card.dataset.layout = id;
            card.setAttribute('role', 'group');
            card.setAttribute('aria-label', name);
            card.toggleAttribute('data-active', current);
            card.append(make('strong', '', name));
            const open = () => edit(item);
            if (!state.list) {
                if (!id.startsWith('own-')) card.append(make('p', 'mw-description', t('editor.about' + id)));
                const preview = button('', open);
                preview.className = 'mw-preview';
                preview.setAttribute('aria-label', t('settings.preview', { name }));
                previews.set(preview, item.root);
                observer.observe(preview);
                card.append(preview);
            }
            const actions = make('div', 'mw-buttons mw-actions');
            const extra = make('div', 'mw-buttons mw-extra');
            extra.hidden = true;
            const choose = button(label(current ? 'active' : 'activate'), () => {
                activate(store, id);
                changed();
                message.textContent = t('settings.activated', { name });
                cards.querySelector<HTMLButtonElement>('[data-active] [aria-expanded]')?.focus();
            }, !current);
            choose.disabled = current;
            const more = button('…', () => {
                extra.hidden = !extra.hidden;
                more.setAttribute('aria-expanded', String(!extra.hidden));
            });
            more.setAttribute('aria-label', t('settings.actions', { name }));
            more.setAttribute('aria-expanded', 'false');
            const pencil = button('✎', open);
            pencil.title = t('edit');
            pencil.setAttribute('aria-label', pencil.title);
            actions.append(choose, pencil, more);
            extra.append(button(label('duplicate'), () => edit(item, true)), button(label('export'), () => share(item)));
            if (state.personal.some(layout => layout.id === id)) {
                extra.append(button(label('rename'), () => {
                    const value = askName(doc, store, t, name, id);
                    if (value && putLayout(doc, store, t, { ...item, name: value }, false)) {
                        changed();
                        cards.children[index].querySelector<HTMLButtonElement>('[aria-expanded]')?.focus();
                    }
                }), button(label('delete'), () => {
                    if (!doc.defaultView?.confirm(t('settings.confirm', { name }))) return;
                    state.personal = state.personal.filter(layout => layout.id !== id);
                    state.order = state.order.filter(key => key !== id);
                    if (current) state.active = 'native';
                    store.set(presetsKey, state);
                    changed();
                    cards.children[Math.min(index, cards.children.length - 1)].querySelector<HTMLButtonElement>('[aria-expanded]')?.focus();
                }));
            }
            for (const offset of [-1, 1]) {
                const target = index + offset;
                const move = button(offset === -1 ? '↑' : '↓', () => {
                    state.order.splice(index, 1);
                    state.order.splice(target, 0, id);
                    store.set(presetsKey, state);
                    refresh();
                    const next = cards.children[target];
                    const menu = next.querySelector<HTMLButtonElement>('[aria-expanded]');
                    menu?.click();
                    menu?.focus();
                });
                move.disabled = target < 0 || target >= ordered.length;
                move.setAttribute('aria-label', label(offset === -1 ? 'up' : 'down'));
                extra.append(move);
            }
            card.append(actions, extra);
            cards.append(card);
        }
    }
    doc.addEventListener('mw-change', refresh);
    store.watch(presetsKey, refresh);
    refresh();
    return root;
}
