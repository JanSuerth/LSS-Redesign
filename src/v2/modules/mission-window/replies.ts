import { featureOn, type Module } from '../../core/modules.ts';
import { type Store } from '../../core/storage.ts';
import { wordsFor } from '../../core/words.ts';
import { readSimModel } from '../sim/model.ts';
import { fillTemplate, placeholders, validTemplates } from '../sim/template.ts';
import type { Item, Text } from './types.ts';

export const libraryKey = 'mission.replyTemplates';
interface Template { name: string; text: string; favorite: boolean }

function normalize(value: unknown): Template[] {
    if (!Array.isArray(value) || value.length > 20) return [];
    const templates = value.map(entry => ({ name: entry?.name, text: entry?.text }));
    return validTemplates(templates) ? templates.map((entry, i) => ({ ...entry, favorite: value[i].favorite === true })) : [];
}

/** An invalid library normalizes to an empty one. Only an explicit empty list may clear a backup. */
export function validLibrary(value: unknown): boolean {
    return Array.isArray(value) && normalize(value).length === value.length
        && value.every(item => item.favorite === undefined || typeof item.favorite === 'boolean');
}

function button(doc: Document, title: string, run: () => void) {
    const node = Object.assign(doc.createElement('button'), { type: 'button', className: 'btn btn-default btn-sm', textContent: title });
    node.addEventListener('click', run);
    return node;
}

function library(doc: Document, store: Store, t: Text) {
    const box = doc.createElement('div');
    const list = doc.createElement('div');
    const input = Object.assign(doc.createElement('input'), { maxLength: 60, placeholder: t('reply.name'), className: 'form-control' });
    const text = Object.assign(doc.createElement('textarea'), { maxLength: 500, placeholder: t('reply.text'), className: 'form-control' });
    for (const field of [input, text]) field.setAttribute('aria-label', field.placeholder);
    const status = doc.createElement('div');
    status.setAttribute('role', 'status');
    let editing: Template | undefined;
    let items = normalize(store.get(libraryKey));
    const set = (item?: Template) => {
        editing = item;
        input.value = item?.name ?? '';
        text.value = item?.text ?? '';
        status.textContent = '';
        input.focus();
    };
    const persist = () => {
        store.set(libraryKey, items);
        refresh();
    };
    function refresh() {
        list.replaceChildren();
        for (const item of items) {
            const row = doc.createElement('div');
            row.className = 'lssr-field-row';
            const star = button(doc, item.favorite ? '★' : '☆', () => {
                item.favorite = !item.favorite;
                persist();
            });
            star.setAttribute('aria-label', t('reply.favorite') + ' · ' + item.name);
            star.setAttribute('aria-pressed', String(item.favorite));
            row.append(star, button(doc, item.name, () => set(item)), button(doc, t('reply.remove'), () => {
                if (!doc.defaultView?.confirm(t('reply.remove') + ' · ' + item.name + '?')) return;
                if (editing === item) set();
                items = items.filter(other => other !== item);
                persist();
            }));
            list.append(row);
        }
    }
    const save = button(doc, t('save'), () => {
        const updated = { name: input.value.trim(), text: text.value.trim(), favorite: editing?.favorite ?? false };
        const next = editing ? items.map(item => item === editing ? updated : item) : [...items, updated];
        if (!normalize(next).length) {
            status.textContent = t('reply.invalid');
            return;
        }
        items = next;
        persist();
        set();
    });
    const examples = doc.createElement('details');
    examples.append(Object.assign(doc.createElement('summary'), { textContent: t('reply.examples') }));
    for (const key of ['arrival', 'missing']) {
        const name = t('reply.' + key);
        const message = t('reply.' + key + 'Text');
        const row = doc.createElement('p');
        row.append(message + ' ', button(doc, t('reply.copy'), () => {
            set();
            input.value = name;
            text.value = message;
        }));
        examples.append(row);
    }
    const keys = doc.createElement('details');
    keys.append(Object.assign(doc.createElement('summary'), { textContent: t('option.placeholders') }));
    for (const key of placeholders) {
        const token = '{' + key + '}';
        const description = t('option.token' + key);
        keys.append(button(doc, token + ' · ' + description, () => {
            text.setRangeText(token, text.selectionStart, text.selectionEnd, 'end');
            text.focus();
        }));
    }
    box.append(list, examples, input, text, keys, save, button(doc, t('cancel'), () => set()), status);
    refresh();
    store.watch(libraryKey, value => {
        items = normalize(value);
        // Keep the draft and only resume editing if the stored version is unchanged.
        const previous = editing;
        editing = items.find(item => item.name === previous?.name && item.text === previous.text);
        refresh();
    });
    return box;
}

export const missionFeatures: Module[] = ['vehicleSuggestion', 'clearSelection', 'replyTemplates'].map(id => ({
    id, pages: [], start() {},
    feature({ document, store }) {
        const t = wordsFor(document, 'missionWindow');
        return { name: t(id), about: t(id + 'About'),
            watchesSettings: id === 'replyTemplates',
            settings: id === 'replyTemplates' ? () => library(document, store, t) : undefined };
    },
    backup: id === 'replyTemplates' ? { [libraryKey]: normalize } : undefined,
}));

/** Only insert into the game's existing field. Sending always requires a separate player action. */
export function mountReplies(doc: Document, store: Store, body: HTMLElement, item: Item, t: Text) {
    const reply = body.querySelector<HTMLElement>('[data-field="reply"]');
    if (reply && item.replyAbove) body.prepend(reply);
    if (!reply) return () => {};
    // Inside the log the native reply heading is a child of the panel's level two heading.
    const heading = reply.querySelector('h4#h2_write_feedback:not([aria-level])');
    heading?.setAttribute('aria-level', '3');
    // The game supplies a single-line input on some hosts and a textarea on others.
    // Preserve native Enter on inputs and Shift+Enter on textareas. Never submit on
    // Shift+Enter from a single-line field, which cannot store line breaks.
    const keydown = (event: KeyboardEvent) => {
        if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing || !event.isTrusted) return;
        const field = event.target;
        if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) || field.id !== 'mission_reply_content') return;
        if (event.shiftKey || event.repeat) {
            if (event.repeat || field instanceof HTMLInputElement) event.preventDefault();
            return;
        }
        if (field instanceof HTMLTextAreaElement && !event.altKey && !event.metaKey && !event.ctrlKey && field.value.trim()) {
            const submit = field.form?.querySelector<HTMLButtonElement | HTMLInputElement>('[type=submit]:enabled');
            if (!submit) return;
            event.preventDefault();
            submit.click();
        }
    };
    reply.addEventListener('keydown', keydown);
    const detach = () => {
        reply.removeEventListener('keydown', keydown);
        heading?.removeAttribute('aria-level');
    };
    if (item.hideTemplates || !featureOn(store, 'replyTemplates')) return detach;
    const items = normalize(store.get(libraryKey));
    if (!items.length) return detach;
    const controls = doc.createElement('div');
    controls.className = 'mw-reply-templates';
    const fill = (entry: Template) => fillTemplate(entry.text, readSimModel(doc));
    const insert = (entry: Template) => {
        const field = reply.querySelector<HTMLInputElement | HTMLTextAreaElement>('#mission_reply_content');
        if (!field || field.disabled || field.readOnly) return;
        const message = fill(entry);
        field.setRangeText(message, field.selectionStart ?? field.value.length, field.selectionEnd ?? field.value.length, 'end');
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.focus();
    };
    const mode = item.templateMode ?? (item.view === 'compact' ? 'menu' : 'select');
    if (mode === 'menu') {
        const menu = doc.createElement('details');
        menu.append(Object.assign(doc.createElement('summary'), { textContent: t('reply.choose') }));
        menu.addEventListener('toggle', () => {
            menu.querySelectorAll('button').forEach(node => node.remove());
            if (!menu.open) return;
            const model = readSimModel(doc);
            for (const entry of items) {
                const option = button(doc, entry.name, () => {
                    menu.open = false;
                    insert(entry);
                });
                option.append(doc.createElement('br'), entry.text, doc.createElement('br'), fillTemplate(entry.text, model));
                menu.append(option);
            }
        });
        controls.append(menu);
    } else if (mode === 'shortcuts') {
        for (const entry of items.filter(item => item.favorite || !items.some(other => other.favorite))) {
            controls.append(button(doc, entry.name, () => insert(entry)));
        }
    } else {
        const select = doc.createElement('select');
        select.setAttribute('aria-label', t('reply.choose'));
        for (const name of [t('reply.choose'), ...items.map(entry => entry.name)]) {
            select.append(Object.assign(doc.createElement('option'), { textContent: name }));
        }
        select.addEventListener('change', () => {
            const entry = items[select.selectedIndex - 1];
            if (entry) insert(entry);
            select.selectedIndex = 0;
        });
        controls.append(select);
    }
    if (item.templatesBelow) reply.append(controls);
    else reply.prepend(controls);
    return () => { detach(); controls.remove(); };
}
