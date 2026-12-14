import { release } from '../../core/release.ts';
import type { wordsFor } from '../../core/words.ts';

type Text = ReturnType<typeof wordsFor>['text'];

// One installation covers all editions. Keep its update preference out of per-edition backups.
export function channelChoice(doc: Document, t: Text) {
    const box = doc.createElement('section');
    if (release.channel === 'development') return box;
    const make = <K extends keyof HTMLElementTagNameMap>(tag: K, properties: Partial<NoInfer<HTMLElementTagNameMap[K]>> = {}): HTMLElementTagNameMap[K] =>
        Object.assign(doc.createElement(tag), properties);
    const name = (channel: string) => t('channel_' + channel);
    box.setAttribute('aria-labelledby', 'lssr-channel-title');
    box.append(make('h3', { id: 'lssr-channel-title', className: 'lssr-section', textContent: t('channelActive', {
        name: name(release.channel), version: release.version,
    }) }));
    // The original standalone beta can receive newer bundles, but cannot change its installer identity.
    if (typeof LSSR_CHANNELS === 'undefined') {
        box.append(make('p', { className: 'lssr-hint', textContent: t('channelMigration') }));
        return box;
    }

    const row = make('div', { className: 'lssr-field-row' });
    const select = make('select', { id: 'lssr-channel' });
    for (const value of ['stable', 'nightly']) select.append(make('option', { value, textContent: name(value) }));
    const apply = make('button', { type: 'button', className: 'btn btn-default btn-sm', textContent: t('channelApply') });
    const status = make('p', { className: 'lssr-status' });
    status.setAttribute('role', 'status');
    row.append(make('label', { className: 'lssr-field', htmlFor: select.id, textContent: t('channel') }), select, apply);
    box.append(row, make('p', { className: 'lssr-hint', textContent: t('channelHint') }), status);

    if (LSSR_CHANNELS.autoCheck && LSSR_CHANNELS.setAutoCheck) {
        const group = make('div', { className: 'lssr-choice' });
        const label = doc.createElement('label');
        const toggle = make('input', { type: 'checkbox', checked: LSSR_CHANNELS.autoCheck() });
        label.append(toggle, doc.createTextNode(t('channelAutomatic')));
        toggle.addEventListener('change', event => {
            if (event.isTrusted) LSSR_CHANNELS.setAutoCheck?.(toggle.checked);
        });
        group.append(label);
        box.append(group);
    }
    let check: HTMLButtonElement | undefined;
    if (LSSR_CHANNELS.check) {
        const checkButton = make('button', { type: 'button', className: 'btn btn-default btn-sm', textContent: t('channelCheck') });
        check = checkButton;
        const notes = make('a', { textContent: t('channelNotes'), target: '_blank', rel: 'noopener noreferrer',
            href: 'https://github.com/JanSuerth/LSS-Redesign/releases' });
        const actions = make('div', { className: 'lssr-field-row' });
        actions.append(checkButton, notes);
        box.append(actions);
        checkButton.addEventListener('click', async event => {
            if (!event.isTrusted || select.disabled || !apply.disabled) return;
            checkButton.disabled = select.disabled = apply.disabled = true;
            const current = name(LSSR_CHANNELS.selected());
            status.textContent = t('channelChecking', { name: current });
            const found = await LSSR_CHANNELS.check?.().catch(() => undefined);
            checkButton.disabled = select.disabled = false;
            sync();
            if (!found) status.textContent = t('channelUnavailable', { name: current, current });
            else if (found.version === release.version && found.channel === release.channel) status.textContent = t('channelCurrent');
            else status.textContent = t('channelReady', { name: name(found.channel) + ' ' + found.version });
        });
    }

    const sync = () => {
        select.value = LSSR_CHANNELS.selected();
        status.textContent = select.value === release.channel ? '' : t('channelReady', { name: name(select.value) });
        if (select.value === 'nightly' && release.channel === 'stable' && LSSR_CHANNELS.previewReady?.() === false) {
            status.textContent = t('channelWaiting');
        }
        apply.disabled = true;
        if (check) check.disabled = select.disabled;
    };
    sync();
    LSSR_CHANNELS.watch(sync);
    select.addEventListener('change', () => {
        if (select.value === LSSR_CHANNELS.selected()) return sync();
        status.textContent = '';
        apply.disabled = false;
        if (check) check.disabled = true;
    });
    apply.addEventListener('click', async event => {
        if (!event.isTrusted || select.disabled) return;
        const target = select.value;
        if (target !== 'stable' && target !== 'nightly') return;
        select.disabled = true;
        apply.disabled = true;
        status.textContent = t('channelChecking', { name: name(target) });
        const ok = await LSSR_CHANNELS.choose(target).catch(() => false);
        select.disabled = false;
        sync();
        if (!ok) status.textContent = t('channelUnavailable', {
            name: name(target), current: name(select.value),
        });
        if (box.getClientRects().length && doc.activeElement === doc.body) {
            select.focus({ preventScroll: true });
            status.scrollIntoView({ block: 'nearest' });
        }
    });
    return box;
}
