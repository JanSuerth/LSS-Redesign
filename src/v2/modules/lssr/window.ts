// The LSSR window (#171): our own settings, opened from the game's header like a game window. It moves by its title
// bar or grip and resizes from every edge, like the game's windows (#170), and remembers its place as window type
// `lssr`. There is no backdrop, and it closes only through its × or Escape.
import { use } from '../../core/services.ts';
import { fit, fromShares, minimumSizes, toShares, type Box } from '../windows/geometry.ts';
import { handlesCss, placeOf, resizeEdges, savePlace, track, visibleArea } from '../windows/handles.ts';
import { fillChangelog, markChangelogSeen } from './changelog.ts';
import { channelChoice } from './channel.ts';
import { fillBackup } from './backup.ts';
import { applyCompact, applyMissionStatus, compactKey, missionStatusKey, missionStatusOf } from '../sim/list.ts';
import { chatHintKey, chatHintOf } from '../desktop/hints.ts';
import { fillFeatures } from './features.ts';
import { layoutSettings } from '../mission-window/index.ts';
import { fillLayouts } from './layouts.ts';
import { fillRedesign, redesignCss } from './redesign.ts';
import { barCss } from '../skins/blocks.ts';
import { languageKey, languages, type wordsFor } from '../../core/words.ts';
import type { Store } from '../../core/storage.ts';

type Text = ReturnType<typeof wordsFor>['text'];

const tabs = ['layout', 'overview', 'mission', 'features', 'skins', 'system', 'backup', 'changelog'] as const;
type Tab = typeof tabs[number];

const css = `
#lssr-window { position: fixed; z-index: 10006; display: flex; flex-direction: column; box-sizing: border-box;
    border: 1px solid var(--lssr-field, rgb(66, 66, 66)); border-radius: var(--lssr-radius, 4px); background: var(--lssr-surface, #fff); color: var(--lssr-text, #333);
    font-family: var(--lssr-font, inherit); font-size: 14px; line-height: 1.43; }
#lssr-window[hidden] { display: none; }
#lssr-window .lssr-settings { display: flex; flex: 1; min-height: 0; }
#lssr-window [role="tablist"] { display: flex; flex-direction: column; flex: 0 0 172px; overflow: auto;
    background: var(--lssr-surface-2, #eee); border-right: 1px solid var(--lssr-line, rgba(127, 127, 127, .35)); padding: 8px 0; }
#lssr-window [role="tab"] { padding: 9px 12px; border: 0 solid transparent; border-left-width: 3px;
    text-align: left; background: none; color: inherit; font: inherit; cursor: pointer; }
#lssr-window [role="tab"]:hover { background: var(--lssr-surface, #fff); }
#lssr-window [role="tab"][aria-selected="true"] { border-color: var(--lssr-primary, #428bca); background: var(--lssr-surface, #fff); font-weight: 600; }
#lssr-window [aria-orientation="vertical"] #lssr-wtab-skins { margin-top: 12px; }
#lssr-window [role="tabpanel"] { flex: 1; min-width: 0; min-height: 0; overflow: auto; padding: 14px 16px; }
#lssr-window [role="tabpanel"] > .mw-settings { margin-top: 0; }
#lssr-window [role="tabpanel"] > .lssr-choice + .lssr-choice { border-top: 1px solid var(--lssr-line, rgba(127, 127, 127, .35)); margin-top: 16px; }
#lssr-window .lssr-settings:has(> [aria-orientation="horizontal"]) { flex-direction: column; }
#lssr-window [role="tablist"][aria-orientation="horizontal"] { flex-flow: row wrap; flex: none; border: 0;
    border-bottom: 1px solid var(--lssr-line, rgba(127, 127, 127, .35)); padding: 0; }
#lssr-window [aria-orientation="horizontal"] [role="tab"] { flex: auto; margin: 0; padding: 5px 8px;
    text-align: center; border-width: 0 0 3px; }
#lssr-window [role="tabpanel"] h3 { margin: 0 0 8px; font-size: 15px; font-weight: 600; }
#lssr-wpanel-changelog { overflow-wrap: anywhere; }
#lssr-wpanel-changelog ul { margin: 0 0 12px; padding-left: 20px; }
#lssr-wpanel-changelog li { margin-bottom: 8px; }
#lssr-wpanel-changelog a { display: inline-block; line-height: 24px; color: inherit; text-decoration: underline; }
#lssr-window .lssr-panel-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 4px 12px;
    margin: 18px 0 6px; padding: 0; border: 0; }
#lssr-window .lssr-panel-list label { display: flex; min-height: 24px; align-items: center; gap: 6px; margin: 0; font-weight: normal; }
#lssr-window .lssr-panel-list input { margin: 0; }
#lssr-window .lssr-hint { margin: 0 0 12px; opacity: .85; font-size: 13px; }
#lssr-window .lssr-status { min-height: 20px; margin: 8px 0 0; font-size: 13px; }
#lssr-window .lssr-layout-list { margin: 0 0 10px; padding: 0; list-style: none; }
#lssr-window .lssr-layout-list > li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 3px 0;
    border-bottom: 1px solid var(--lssr-line, rgba(127, 127, 127, .2)); }
#lssr-window .lssr-layout-name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
#lssr-window .lssr-layout-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; flex-basis: 100%; padding: 2px 0 4px; }
#lssr-window .lssr-layout-actions[hidden] { display: none; }
#lssr-window .lssr-name-form { display: flex; flex: 1; align-items: center; gap: 6px; }
#lssr-window .lssr-name-form input { flex: 1; min-width: 0; height: 26px; }
#lssr-window h3.lssr-section, #lssr-window h3 + .lssr-layout-list + h3 { margin-top: 16px; }
#lssr-window .lssr-check { display: flex; align-items: center; gap: 6px; margin: 0 0 10px; }
#lssr-window .lssr-check label, #lssr-window label[for="lssr-backup-file"] { margin: 0; font-weight: normal; }
#lssr-window input[type="file"] { margin: 4px 0 10px; }
#lssr-window .lssr-choice { margin: 6px 0 0; padding: 0; border: 0; }
#lssr-window .lssr-choice legend { margin: 8px 0 6px; padding: 0; border: 0; color: inherit; font-size: 15px; font-weight: 600; }
#lssr-window .lssr-choice label { display: flex; min-height: 24px; align-items: center; gap: 6px; margin: 0 0 4px; font-weight: normal; }
#lssr-window .lssr-choice input { margin: 0; }
#lssr-window .lssr-feature { margin: 0 0 12px; padding: 0 0 8px; border-bottom: 1px solid var(--lssr-line, rgba(127, 127, 127, .2)); }
#lssr-window .lssr-feature > .lssr-check { margin: 0 0 2px; }
#lssr-window .lssr-feature > .lssr-check label { font-weight: 600; }
#lssr-window .lssr-feature > .lssr-hint { margin: 0 0 6px 22px; }
#lssr-window .lssr-feature-settings { margin: 0 0 0 22px; }
#lssr-window .lssr-feature-settings[hidden] { display: none; }
#lssr-window .lssr-field-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 0 0 8px; }
#lssr-window .lssr-field-row[hidden] { display: none; }
#lssr-window .lssr-field { margin: 0; font-weight: normal; }
#lssr-window .lssr-field-row :is(select, input) { flex: 1 1 160px; min-width: 0; max-width: 100%; }
#lssr-window details > summary { min-height: 24px; cursor: pointer; overflow-wrap: anywhere; }
#lssr-window details > [role="status"]:empty { min-height: 0; margin: 0; }
#lssr-window details > button[hidden] { display: none; }
#lssr-window .lssr-first-responder-list { display: grid; gap: 2px; margin: 4px 0; }
#lssr-window .lssr-first-responder-list label { display: flex; align-items: center; gap: 6px; min-height: 24px; margin: 0;
    font-weight: normal; overflow-wrap: anywhere; }
#lssr-window .lssr-first-responder-list label[hidden] { display: none; }
#lssr-window .lssr-first-responder-list input { flex: none; margin: 0; }
#lssr-window :is(input, select, summary):focus-visible { outline: 2px solid var(--lssr-primary, #428bca); outline-offset: 1px; }
#lssr-window button:focus-visible { outline: 2px solid var(--lssr-primary, #428bca); outline-offset: -2px; }
`;

/** The header item's look, there from the start. */
const headerCss = `
#lssr-menu-link { display: flex; align-items: center; gap: 6px; }
#lssr-menu-link svg { width: 18px; height: 18px; flex: none; }
/* Without the game's menu bar the item takes the page's text colour. */
.lssr-menu-own #lssr-menu-link { color: inherit; }
.lssr-menu-own #lssr-menu-link:is(:hover, :focus) { background: var(--lssr-surface-2, #eee); }
/* In a narrow window the header keeps the icon only; the name stays for screen readers. */
@media (max-width: 1399px) {
    #lssr-menu-link .lssr-menu-text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0);
        white-space: nowrap; }
}
`;

const icon = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" '
    + 'stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/>'
    + '<circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>';

export function createLssrWindow(doc: Document, store: Store, t: Text) {
    const style = doc.createElement('style');
    style.id = 'lssr-window-style';
    style.textContent = barCss + css + redesignCss + (doc.getElementById('lssr-windows-style') ? '' : handlesCss);
    doc.head.append(style);

    const element = doc.createElement('section');
    element.id = 'lssr-window';
    element.hidden = true;
    element.setAttribute('role', 'dialog');
    element.setAttribute('aria-labelledby', 'lssr-window-title');

    const bar = doc.createElement('div');
    bar.className = 'lssr-window-bar lssr-bar';
    const grip = Object.assign(doc.createElement('button'), { type: 'button', className: 'lssr-window-grip lssr-bar-grip', title: t('move') });
    grip.setAttribute('aria-label', t('move'));
    const title = Object.assign(doc.createElement('h2'), { id: 'lssr-window-title', className: 'lssr-bar-title', textContent: t('title') });
    const close = Object.assign(doc.createElement('button'), { type: 'button', className: 'lssr-window-close lssr-bar-close', title: t('close') });
    close.setAttribute('aria-label', t('close'));
    close.innerHTML = '<span aria-hidden="true">×</span>';
    bar.append(grip, title, close);

    const tablist = doc.createElement('div');
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', t('tabs'));
    const settings = Object.assign(doc.createElement('div'), { className: 'lssr-settings' });
    let active: Tab = 'layout';
    const tabButtons = tabs.map(key => {
        const tab = Object.assign(doc.createElement('button'), { type: 'button', id: `lssr-wtab-${key}`, textContent: t(key) });
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', `lssr-wpanel-${key}`);
        tab.addEventListener('click', () => select(key));
        return tab;
    });
    tablist.append(...tabButtons);
    tablist.addEventListener('keydown', event => {
        const index = tabs.indexOf(active);
        const destinations: Partial<Record<string, number>> = {
            ArrowDown: index + 1, ArrowUp: index - 1, ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1,
        };
        const next = destinations[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(tabs[(next + tabs.length) % tabs.length]);
        tabButtons[tabs.indexOf(active)].focus();
    });
    const tabPanels = tabs.map(key => {
        const panel = Object.assign(doc.createElement('div'), { id: `lssr-wpanel-${key}` });
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', `lssr-wtab-${key}`);
        panel.tabIndex = 0;
        return panel;
    });
    const select = (key: Tab) => {
        active = key;
        tabs.forEach((name, index) => {
            const selected = name === key;
            tabButtons[index].setAttribute('aria-selected', String(selected));
            tabButtons[index].tabIndex = selected ? 0 : -1;
            tabPanels[index].hidden = !selected;
        });
        if (active === 'changelog' && !element.hidden) markChangelogSeen(store);
    };
    select(active);
    // The tabs show stored values and follow changes from other game tabs. A restored backup writes the store in this
    // page, which the store reports to no one, so after a restore every value a tab watches is read again.
    const rereads: Array<() => void> = [];
    const shown: Store = {
        get: store.get,
        set: store.set,
        watch(key, listener) {
            store.watch(key, listener);
            rereads.push(() => listener(store.get(key)));
        },
    };
    const panel = (key: Tab) => tabPanels[tabs.indexOf(key)];
    fillLayout(doc, panel('layout'), t);
    const overview = panel('overview');
    if (doc.getElementById('missions_outer')) overview.append(compactChoice(doc, t, shown), missionStatusChoice(doc, t, shown));
    overview.append(chatHintChoice(doc, t, shown));
    panel('mission').append(layoutSettings(doc, shown));
    fillFeatures(doc, panel('features'), t, shown);
    const skins = panel('skins');
    skins.textContent = t('noSkins');
    use('skins', service => {
        skins.replaceChildren();
        fillRedesign(doc, skins, t, service);
    });
    panel('system').append(languageChoice(doc, t, shown), channelChoice(doc, t));
    fillBackup(doc, panel('backup'), t, store, () => {
        for (const reread of [...rereads]) reread();
    });
    fillChangelog(doc, panel('changelog'), t);

    // Place, size and the controls shared with the game's windows.
    const area = () => visibleArea(doc);
    const view = () => ({ width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight });
    const minimum = () => minimumSizes.lssr;
    const rect = () => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return { x: left, y: top, width, height };
    };
    const place = (next: Box) => {
        tablist.setAttribute('aria-orientation', next.width < 560 ? 'horizontal' : 'vertical');
        Object.assign(element.style, { left: `${next.x}px`, top: `${next.y}px`, width: `${next.width}px`, height: `${next.height}px` });
    };
    const save = () => savePlace(store, 'lssr', toShares(rect(), view()));
    const placer = { rect, place, save };
    const moveBy = (start: Box, dx: number, dy: number) => fit({ ...start, x: start.x + dx, y: start.y + dy }, area(), minimum());
    track(doc, grip, 'grabbing', placer, moveBy);
    track(doc, title, 'grabbing', placer, moveBy);
    grip.addEventListener('keydown', event => {
        const step = event.shiftKey ? 50 : 10;
        const offsets: Partial<Record<string, [number, number]>> = {
            ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
        };
        const offset = offsets[event.key];
        if (!offset) return;
        event.preventDefault();
        place(moveBy(rect(), offset[0], offset[1]));
        save();
    });
    settings.append(tablist, ...tabPanels);
    element.append(bar, settings, ...resizeEdges(doc, placer, area, minimum));
    doc.body.append(element);

    /** Where it opens: its remembered place, or beside the right edge below the header. */
    const restore = () => {
        const visible = area();
        const remembered = placeOf(store, 'lssr');
        const width = 640;
        const fallback = { x: visible.x + visible.width - width - 35, y: visible.y + 10, width, height: Math.min(560, visible.height - 20) };
        place(fit(remembered ? fromShares(remembered, view()) : fallback, visible, minimum()));
    };
    addEventListener('resize', () => {
        if (!element.hidden) restore();
    });

    let opener: HTMLElement | null = null;
    const listeners = new Set<(open: boolean) => void>();
    const setOpen = (open: boolean) => {
        if (open === !element.hidden) return;
        element.hidden = !open;
        if (open) {
            restore();
            tabButtons[tabs.indexOf(active)].focus();
        } else {
            opener?.focus();
        }
        for (const listener of listeners) listener(open);
    };
    close.addEventListener('click', () => setOpen(false));
    element.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        setOpen(false);
    });

    return {
        /** Opens on the changelog for new release notes (#159). */
        openChangelog(from: HTMLElement) {
            opener = from;
            select('changelog');
            setOpen(true);
            markChangelogSeen(store);
        },
        /** The control that opened it gets the focus back on close. */
        toggle(from: HTMLElement) {
            opener = from;
            setOpen(Boolean(element.hidden));
        },
        onToggle: (listener: (open: boolean) => void) => listeners.add(listener),
    };
}

/**
 * The Layout tab: the layouts to apply or save (layouts.ts), and every panel this page has, to show or hide.
 */
function fillLayout(doc: Document, panel: HTMLElement, t: Text) {
    const message = Object.assign(doc.createElement('p'), { textContent: t('noDesktop') });
    panel.append(message);
    use('desktop', service => {
        const desktop = service;
        message.remove();
        const status = Object.assign(doc.createElement('p'), { className: 'lssr-status' });
        status.setAttribute('role', 'status');
        fillLayouts(doc, panel, t, desktop, status);
        const list = doc.createElement('fieldset');
        list.className = 'lssr-panel-list';
        const legend = Object.assign(doc.createElement('legend'), { textContent: t('panels') });
        legend.style.cssText = 'margin: 0 0 6px; padding: 0; border: 0; font-size: 15px; font-weight: 600; grid-column: 1 / -1;';
        list.append(legend);
        const boxes = new Map(desktop.panels().map(({ id, label }) => {
            const row = doc.createElement('label');
            const box = Object.assign(doc.createElement('input'), { type: 'checkbox' });
            box.addEventListener('change', () => desktop.show(id, box.checked));
            row.append(box, doc.createTextNode(label));
            list.append(row);
            return [id, box];
        }));
        const hint = Object.assign(doc.createElement('p'), { className: 'lssr-hint', textContent: t('panelsHint') });
        const sync = () => {
            for (const { id, shown } of desktop.panels()) {
                const box = boxes.get(id);
                if (box) box.checked = shown;
            }
        };
        sync();
        desktop.subscribe(sync);
        panel.append(list, hint, status);
    });
}

function missionStatusChoice(doc: Document, t: Text, store: Store) {
    const group = Object.assign(doc.createElement('fieldset'), { className: 'lssr-choice' });
    group.append(Object.assign(doc.createElement('legend'), { textContent: t('missionStatus') }));
    const inputs = (['stripe', 'shape', 'both'] as const).map(value => {
        const label = doc.createElement('label');
        const input = Object.assign(doc.createElement('input'), { type: 'radio', name: 'lssr-mission-status', value });
        input.addEventListener('change', () => {
            if (!input.checked) return;
            store.set(missionStatusKey, value);
            applyMissionStatus(doc, value);
        });
        label.append(input, doc.createTextNode(t(`missionStatus_${value}`)));
        group.append(label);
        return input;
    });
    const sync = (value: unknown) => {
        const chosen = missionStatusOf(value);
        for (const input of inputs) input.checked = input.value === chosen;
    };
    sync(store.get(missionStatusKey));
    store.watch(missionStatusKey, sync);
    return group;
}

function compactChoice(doc: Document, t: Text, store: Store) {
    const group = Object.assign(doc.createElement('div'), { className: 'lssr-choice' });
    const label = doc.createElement('label');
    const input = Object.assign(doc.createElement('input'), { type: 'checkbox' });
    const hint = Object.assign(doc.createElement('p'), { className: 'lssr-hint', id: 'lssr-compact-hint', textContent: t('compactHint') });
    input.setAttribute('aria-describedby', hint.id);
    input.checked = store.get(compactKey) === true;
    store.watch(compactKey, value => { input.checked = value === true; });
    input.addEventListener('change', () => {
        store.set(compactKey, input.checked);
        applyCompact(doc, input.checked);
    });
    label.append(input, doc.createTextNode(t('compactMissions')));
    group.append(label, hint);
    return group;
}

/**
 * The language of LSS-Redesign's texts in this game edition (#161): Automatic follows the game, or one of the locale
 * files. The texts are drawn once per page, so a choice applies after the next load; the status says so.
 */
function languageChoice(doc: Document, t: Text, store: Store) {
    const group = Object.assign(doc.createElement('fieldset'), { className: 'lssr-choice' });
    group.append(Object.assign(doc.createElement('legend'), { textContent: t('language') }));
    const status = Object.assign(doc.createElement('p'), { className: 'lssr-status' });
    status.setAttribute('role', 'status');
    const options = [{ code: 'auto', name: t('language_auto') }, ...languages()];
    const inputs = options.map(({ code, name }) => {
        const label = doc.createElement('label');
        const input = Object.assign(doc.createElement('input'), { type: 'radio', name: 'lssr-language', value: code });
        if (code !== 'auto') label.lang = code;
        input.addEventListener('change', () => {
            if (!input.checked) return;
            store.set(languageKey, code);
            status.textContent = t('languageChosen', { name });
        });
        label.append(input, doc.createTextNode(name));
        group.append(label);
        return input;
    });
    const sync = (value: unknown) => {
        const chosen = typeof value === 'string' && options.some(option => option.code === value) ? value : 'auto';
        for (const input of inputs) input.checked = input.value === chosen;
    };
    sync(store.get(languageKey));
    store.watch(languageKey, sync);
    group.append(Object.assign(doc.createElement('p'), { className: 'lssr-hint', textContent: t('languageHint') }), status);
    return group;
}

/**
 * What the chat tab's hint counts while the chat is behind another tab (#158).
 */
function chatHintChoice(doc: Document, t: Text, store: Store) {
    const group = Object.assign(doc.createElement('fieldset'), { className: 'lssr-choice' });
    group.append(Object.assign(doc.createElement('legend'), { textContent: t('chatHint') }));
    const inputs = (['mentions', 'all'] as const).map(value => {
        const label = doc.createElement('label');
        const input = Object.assign(doc.createElement('input'), { type: 'radio', name: 'lssr-chat-hint', value });
        input.addEventListener('change', () => {
            if (input.checked) store.set(chatHintKey, value);
        });
        label.append(input, doc.createTextNode(t(`chatHint_${value}`)));
        group.append(label);
        return input;
    });
    const sync = (value: unknown) => {
        const chosen = chatHintOf(value);
        for (const input of inputs) input.checked = input.value === chosen;
    };
    sync(store.get(chatHintKey));
    store.watch(chatHintKey, sync);
    group.append(Object.assign(doc.createElement('p'), { className: 'lssr-hint', textContent: t('chatHintHint') }));
    return group;
}

/**
 * The LSSR item in the game's header, right before its help menu.
 */
export function createHeaderItem(doc: Document, t: Text): HTMLAnchorElement {
    const style = doc.createElement('style');
    style.id = 'lssr-menu-style';
    style.textContent = headerCss;
    doc.head.append(style);
    const item = doc.createElement('li');
    item.id = 'lssr-menu-item';
    const link = doc.createElement('a');
    link.id = 'lssr-menu-link';
    link.href = '#';
    link.setAttribute('role', 'button');
    link.setAttribute('aria-controls', 'lssr-window');
    link.setAttribute('aria-expanded', 'false');
    // The visible name is the accessible name; the title explains it.
    link.title = t('itemLabel');
    // A link styled as the game's header items, so Space presses it as Enter does.
    link.addEventListener('keydown', event => {
        if (event.key !== ' ') return;
        event.preventDefault();
        link.click();
    });
    link.innerHTML = icon;
    link.append(Object.assign(doc.createElement('span'), { className: 'lssr-menu-text', textContent: t('item') }));
    item.append(link);
    const list = doc.querySelector('#navbar-main-collapse ul.navbar-right');
    const help = list?.querySelector(':scope > #help_menu');
    if (list) list.insertBefore(item, help ?? null);
    else {
        // A page without the game's menu bar (the fixtures): its own list in the header.
        const own = doc.createElement('ul');
        own.className = 'nav navbar-nav lssr-menu-own';
        own.style.cssText = 'display: inline-flex; margin: 0 0 0 12px; padding: 0; list-style: none; vertical-align: middle;';
        own.append(item);
        (doc.getElementById('col_navbar_holder') ?? doc.body).append(own);
    }
    return link;
}
