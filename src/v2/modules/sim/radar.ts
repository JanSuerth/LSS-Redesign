import { wordsFor } from '../../core/words.ts';
import { createIcon } from './icons.ts';

const groups = ['unattended', 'missing', 'patients'] as const;
type Group = typeof groups[number];

/** Navigate the current list in place. Never activate a link, rewrite filters or keep mission identifiers. */
export function mountRadar(doc: Document, foot: HTMLElement, body: Element, refresh: () => void) {
    const t = wordsFor(doc, 'sim');
    const button = (parent: Element, name: string, icon?: string) => {
        const node = doc.createElement('button');
        node.type = 'button';
        if (icon) {
            node.title = name;
            node.setAttribute('aria-label', name);
            node.append(createIcon(doc, icon));
        } else node.textContent = name;
        parent.append(node);
        return node;
    };
    const toggle = button(foot, t('radar.title'));
    toggle.className = 'lssr-radar-toggle';
    toggle.append(createIcon(doc, 'caret-up'));
    toggle.setAttribute('aria-expanded', 'false');
    const deck = doc.createElement('div');
    deck.className = 'lssr-radar';
    deck.hidden = true;
    deck.setAttribute('role', 'group');
    deck.setAttribute('aria-label', t('radar.title'));
    foot.append(deck);
    const matches: Record<Group, Element[]> = { unattended: [], missing: [], patients: [] };
    let active: Group | undefined;
    let selected: Element | undefined;
    const tabs = groups.map(group => {
        const node = button(deck, t('radar.' + group));
        const count = doc.createElement('span');
        node.append(count);
        node.onclick = () => jump(group, 1);
        return { group, node, count };
    });
    const bar = doc.createElement('div');
    deck.append(bar);
    const previous = button(bar, t('radar.previous'), 'caret-up');
    const status = doc.createElement('span');
    status.setAttribute('role', 'status');
    bar.append(status);
    const focus = button(bar, t('radar.focus'));
    const control = () => selected?.querySelector<HTMLElement>('.mission-alarm-button');
    focus.onclick = () => control()?.focus();
    const next = button(bar, t('radar.next'), 'caret-down');
    previous.onclick = () => { if (active) jump(active, -1); };
    next.onclick = () => { if (active) jump(active, 1); };

    function clear() {
        selected?.removeAttribute('data-lssr-target');
        selected = undefined;
        active = undefined;
    }
    function render() {
        if (deck.hidden) return;
        if (active && selected && !matches[active].includes(selected)) clear();
        for (const { group, node, count } of tabs) {
            const size = matches[group].length;
            if (count.textContent !== String(size)) count.textContent = String(size);
            node.setAttribute('aria-pressed', String(group === active));
            node.setAttribute('aria-disabled', String(!size));
        }
        const text = active && selected ? t('radar.position', {
            group: t('radar.' + active), current: matches[active].indexOf(selected) + 1, total: matches[active].length,
        }) : t(groups.some(group => matches[group].length) ? 'radar.choose' : 'radar.empty');
        focus.hidden = !control();
        if (status.textContent !== text) status.textContent = text;
        for (const arrow of [previous, next]) arrow.setAttribute('aria-disabled', String(!active));
    }
    function jump(group: Group, step: number) {
        const rows = matches[group];
        if (!rows.length) return;
        const index = active === group && selected ? rows.indexOf(selected) : -1;
        clear();
        active = group;
        selected = rows[(index + step + rows.length) % rows.length];
        selected.setAttribute('data-lssr-target', '');
        render();
        const rect = selected.getBoundingClientRect();
        const viewport = body.getBoundingClientRect();
        body.scrollTop += rect.top - viewport.top - Math.max(0, (body.clientHeight - rect.height) / 2);
    }
    toggle.onclick = () => {
        deck.hidden = !deck.hidden;
        toggle.setAttribute('aria-expanded', String(!deck.hidden));
        if (deck.hidden) clear();
        refresh();
    };
    foot.onkeydown = event => {
        if (event.key === 'Escape' && !deck.hidden) {
            event.stopPropagation();
            toggle.click();
            toggle.focus();
        }
    };
    return {
        reset() { for (const group of groups) matches[group].length = 0; },
        collect(panel: Element, patients: number) {
            if (deck.hidden) return;
            if (panel.classList.contains('mission_panel_red')) matches.unattended.push(panel);
            if (patients) matches.patients.push(panel);
            const missing = panel.querySelector<HTMLElement>('[id^="mission_missing_"]:not([id^="mission_missing_short_"])');
            if (missing?.textContent?.trim() && missing.offsetParent !== null) matches.missing.push(panel);
        },
        render, clear,
    };
}
