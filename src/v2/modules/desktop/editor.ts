// The renderer mutates active tabs and split shares. Only hand it copies of history entries.
import { wordsFor } from '../../core/words.ts';
import type { Node } from './layout.ts';
import type { Desktop } from './render.ts';

type Layout = Node | null;
interface Preset { name: string; tree: Layout }

const css = `
#lssr-desktop-editor { position: fixed; inset: auto 0 0; z-index: 3; display: flex; align-items: center;
    flex-wrap: wrap; gap: 6px; padding: 6px 10px; background: var(--lssr-surface, Canvas); color: var(--lssr-text, CanvasText);
    border-top: 2px solid var(--lssr-primary, Highlight); font: inherit; }
#lssr-desktop-editor strong { margin-right: 6px; }
#lssr-desktop-editor :is(button, select) { min-height: 32px; padding: 3px 10px; border-radius: var(--lssr-radius);
    border: 1px solid var(--lssr-field, GrayText); background: var(--lssr-surface, Canvas); color: inherit; font: inherit; cursor: pointer; }
#lssr-desktop-editor select { max-width: min(100%, max(21vw, 14em)); }
#lssr-desktop-editor .lssr-editor-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; margin-left: auto; }
#lssr-desktop-editor button:disabled { opacity: .5; cursor: default; }
#lssr-desktop-editor :is(button:enabled:hover, select:hover) { border-color: var(--lssr-primary, Highlight); }
#lssr-desktop-editor :focus-visible { outline: 2px solid var(--lssr-primary, Highlight); outline-offset: 1px; }
#lssr-desktop-editor button:last-child { background: var(--lssr-primary, Highlight); color: var(--lssr-on-primary, HighlightText); }
#lssr-desktop-editor [role=status]:not(:empty) { flex-basis: 100%; }
@media (pointer: coarse) { #lssr-desktop-editor :is(button, select) { min-height: 44px; } }
`;

export function startEditor(doc: Document, view: Desktop, presets: Preset[], finish: (save: boolean, tree: Layout) => void) {
    const t = wordsFor(doc, 'desktop');
    const settings = wordsFor(doc, 'lssr');
    const bar = doc.createElement('div');
    bar.id = 'lssr-desktop-editor';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', t('edit'));
    const status = doc.createElement('span');
    status.setAttribute('role', 'status');
    const select = doc.createElement('select');
    select.setAttribute('aria-label', settings('layouts'));
    select.add(new Option(settings('layouts'), ''));
    select.options[0].disabled = true;
    presets.forEach(({ name }, index) => select.add(new Option(name, String(index))));
    const button = (label: string, run: () => void) => Object.assign(doc.createElement('button'),
        { type: 'button', textContent: label, onclick: () => { if (!view.busy()) run(); } });
    const apply = button(settings('apply'), () => {
        const preset = presets[select.selectedIndex - 1];
        if (!preset) return;
        record(preset.tree);
        view.show(structuredClone(preset.tree));
    });
    select.selectedIndex = 0;
    apply.disabled = true;
    select.onchange = () => { apply.disabled = select.selectedIndex < 1; };
    const undo = button(t('undo'), () => step(-1));
    const redo = button(t('redo'), () => step(1));
    const cancel = button(settings('cancel'), () => close(false));
    const save = button(settings('save'), () => close(true));
    const initial = view.snapshot();
    const history = [initial];
    let index = 0;
    const sync = () => {
        undo.disabled = index === 0;
        redo.disabled = index === history.length - 1;
    };
    const record = (tree: Layout) => {
        if (JSON.stringify(history[index]) === JSON.stringify(tree)) return;
        history.splice(index + 1, Infinity, structuredClone(tree));
        if (history.length > 51) history.shift();
        index = history.length - 1;
        sync();
    };
    const step = (delta: number) => {
        const source = delta < 0 ? undo : redo;
        const focused = doc.activeElement === source;
        index += delta;
        view.show(structuredClone(history[index]));
        sync();
        if (focused && source.disabled) (delta < 0 ? redo : undo).focus();
    };
    const escape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || event.defaultPrevented || view.busy() || doc.getElementById('lssr-add-menu')) return;
        event.preventDefault();
        close(false);
    };
    const resize = () => { view.root.style.bottom = `${bar.offsetHeight}px`; };
    const observer = new ResizeObserver(resize);
    const close = (commit: boolean) => {
        view.root.removeEventListener('keydown', escape);
        observer.disconnect();
        bar.remove();
        view.root.style.removeProperty('bottom');
        view.edit(false);
        finish(commit, commit ? view.snapshot() : initial);
        view.root.querySelector<HTMLElement>('.lssr-edit')?.focus();
    };
    const actions = Object.assign(doc.createElement('div'), { className: 'lssr-editor-actions' });
    actions.append(undo, redo, cancel, save);
    bar.append(Object.assign(doc.createElement('style'), { textContent: css }), status,
        Object.assign(doc.createElement('strong'), { textContent: t('edit') }), select, apply, actions);
    bar.addEventListener('keydown', escape);
    view.root.addEventListener('keydown', escape);
    view.root.after(bar);
    resize();
    observer.observe(bar);
    sync();
    view.edit(true);
    view.show(structuredClone(initial));
    select.focus();
    return { record, warn: () => { status.textContent = t('changed'); } };
}
