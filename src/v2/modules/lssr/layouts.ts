// The layout list in the LSSR window's Layout tab (#172): the built-in presets, and the player's own layouts with a
// name, each to apply, overwrite, rename or delete.

import { presetLimit } from '../desktop/presets.ts';
import type { DesktopService } from '../desktop/index.ts';
import type { wordsFor } from '../../core/words.ts';

type Text = ReturnType<typeof wordsFor>['text'];

const make = <K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, properties: Partial<NoInfer<HTMLElementTagNameMap[K]>> = {}): HTMLElementTagNameMap[K] =>
    Object.assign(doc.createElement(tag), properties);
const button = (doc: Document, text: string, className = 'btn btn-default btn-xs') => make(doc, 'button', { type: 'button', className, textContent: text });

/** Populates the preset list and announces the result of each action in the status. */
export function fillLayouts(doc: Document, container: HTMLElement, t: Text, desktop: DesktopService, status: HTMLElement) {
    const say = (text: string) => { status.textContent = text; };

    const builtInList = make(doc, 'ul', { className: 'lssr-layout-list' });
    builtInList.setAttribute('aria-labelledby', 'lssr-layouts-built-in');
    for (const id of desktop.presets().builtIn) {
        const name = t(`preset.${id}`);
        const apply = button(doc, t('apply'));
        apply.setAttribute('aria-label', `${t('apply')}: ${name}`);
        apply.addEventListener('click', () => {
            desktop.applyPreset(id);
            say(t('applied', { name }));
        });
        const row = make(doc, 'li');
        row.append(make(doc, 'span', { className: 'lssr-layout-name', textContent: name }), apply);
        builtInList.append(row);
    }

    const ownList = make(doc, 'ul', { className: 'lssr-layout-list' });
    ownList.setAttribute('aria-labelledby', 'lssr-layouts-own');
    const empty = make(doc, 'p', { className: 'lssr-hint', textContent: t('noOwn') });
    const saveButton = button(doc, t('saveCurrent'), 'btn btn-default btn-sm');

    /**
     * A small form for a name, in place of what it edits.
     */
    const nameForm = (value: string, done: (name: string) => void, cancelled: () => void) => {
        const form = make(doc, 'form', { className: 'lssr-name-form' });
        const input = make(doc, 'input', { type: 'text', className: 'form-control input-sm', value, maxLength: 40, required: true });
        input.setAttribute('aria-label', t('name'));
        const cancel = button(doc, t('cancel'));
        form.append(input, make(doc, 'button', { type: 'submit', className: 'btn btn-primary btn-xs', textContent: t('save') }), cancel);
        form.addEventListener('submit', event => {
            event.preventDefault();
            if (input.value.trim()) done(input.value);
        });
        cancel.addEventListener('click', cancelled);
        form.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;
            // Escape leaves the form, not the window.
            event.stopPropagation();
            cancelled();
        });
        return { form, input };
    };

    let shown = '';
    /** Focuses the Apply button for the requested layout after rebuilding the list. */
    const renderOwn = (focusId?: string) => {
        const own = desktop.presets().own;
        shown = JSON.stringify(own);
        empty.hidden = own.length > 0;
        ownList.replaceChildren(...own.map(({ id, name }) => {
            const row = make(doc, 'li');
            row.dataset.preset = id;
            const label = make(doc, 'span', { className: 'lssr-layout-name', textContent: name });
            const apply = button(doc, t('apply'));
            apply.setAttribute('aria-label', `${t('apply')}: ${name}`);
            apply.addEventListener('click', () => {
                desktop.applyPreset(id);
                say(t('applied', { name }));
            });
            const more = button(doc, '⋯');
            more.setAttribute('aria-label', t('more', { name }));
            more.setAttribute('aria-expanded', 'false');
            const actions = make(doc, 'div', { className: 'lssr-layout-actions', hidden: true });
            actions.id = `lssr-actions-${id}`;
            more.setAttribute('aria-controls', actions.id);
            more.addEventListener('click', () => {
                actions.hidden = !actions.hidden;
                more.setAttribute('aria-expanded', String(!actions.hidden));
                if (!actions.hidden) actions.querySelector('button')?.focus();
            });
            const overwrite = button(doc, t('overwrite'));
            overwrite.addEventListener('click', () => {
                if (!desktop.overwrite(id)) return say(t('emptyLayout'));
                renderOwn(id);
                say(t('overwritten', { name }));
            });
            const rename = button(doc, t('rename'));
            rename.addEventListener('click', () => {
                const { form, input } = nameForm(name, next => {
                    desktop.rename(id, next);
                    renderOwn(id);
                    say(t('renamed', { name: next.trim() }));
                }, () => renderOwn(id));
                row.replaceChildren(form);
                input.select();
                input.focus();
            });
            const remove = button(doc, t('remove'));
            remove.addEventListener('click', () => {
                const confirm = make(doc, 'div', { className: 'lssr-layout-actions' });
                const yes = button(doc, t('remove'), 'btn btn-danger btn-xs');
                const no = button(doc, t('cancel'));
                confirm.append(make(doc, 'span', { textContent: t('confirmRemove', { name }) }), yes, no);
                yes.addEventListener('click', () => {
                    desktop.remove(id);
                    renderOwn();
                    saveButton.focus();
                    say(t('removed', { name }));
                });
                no.addEventListener('click', () => renderOwn(id));
                actions.replaceChildren(confirm);
                no.focus();
            });
            actions.append(overwrite, rename, remove);
            row.append(label, apply, more, actions);
            return row;
        }));
        if (focusId) ownList.querySelector<HTMLButtonElement>(`[data-preset="${focusId}"] button`)?.focus();
    };
    renderOwn();
    // Another tab changed the list: show it, unless nothing changed (a layout change also calls back).
    desktop.subscribe(() => {
        if (JSON.stringify(desktop.presets().own) !== shown && !ownList.querySelector('form')) renderOwn();
    });

    const saveWarning = () => desktop.presets().own.length >= presetLimit
        ? t('layoutLimit', { count: presetLimit }) : t('emptyLayout');
    saveButton.addEventListener('click', () => {
        const count = desktop.presets().own.length;
        if (count >= presetLimit || !desktop.panels().some(panel => panel.shown)) return say(saveWarning());
        const { form, input } = nameForm(`${t('defaultName')} ${count + 1}`, name => {
            const id = desktop.saveCurrent(name);
            if (!id) return say(saveWarning());
            form.replaceWith(saveButton);
            renderOwn(id);
            say(t('saved', { name: name.trim() }));
        }, () => {
            form.replaceWith(saveButton);
            saveButton.focus();
        });
        saveButton.replaceWith(form);
        input.select();
        input.focus();
    });

    container.append(
        make(doc, 'h3', { id: 'lssr-layouts-built-in', textContent: t('builtIn') }), builtInList,
        make(doc, 'h3', { id: 'lssr-layouts-own', textContent: t('own') }), ownList, empty, saveButton,
    );
}
