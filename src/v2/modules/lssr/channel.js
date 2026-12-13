import { release } from '../../core/release.js';

// One installation covers all editions. Keep its update preference out of per-edition backups.
/**
 * @param {Document} doc
 * @param {(key: string, values?: Record<string, string | number>) => string} t
 */
export function channelChoice(doc, t) {
    const box = doc.createElement('section');
    if (release.channel === 'development') return box;
    const make = (tag, properties) => Object.assign(doc.createElement(tag), properties);
    const name = channel => t('channel_' + channel);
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
    for (const value of ['stable', 'beta']) select.append(make('option', { value, textContent: name(value) }));
    const apply = make('button', { type: 'button', className: 'btn btn-default btn-sm', textContent: t('channelApply') });
    const status = make('p', { className: 'lssr-status' });
    status.setAttribute('role', 'status');
    row.append(make('label', { className: 'lssr-field', htmlFor: select.id, textContent: t('channel') }), select, apply);
    box.append(row, make('p', { className: 'lssr-hint', textContent: t('channelHint') }), status);

    const sync = () => {
        select.value = LSSR_CHANNELS.selected();
        status.textContent = select.value === release.channel ? '' : t('channelReady', { name: name(select.value) });
        if (select.value === 'beta' && release.channel === 'stable' && LSSR_CHANNELS.previewReady?.() === false) {
            status.textContent = t('channelWaiting');
        }
        apply.disabled = true;
    };
    sync();
    LSSR_CHANNELS.watch(sync);
    select.addEventListener('change', () => {
        if (select.value === LSSR_CHANNELS.selected()) return sync();
        status.textContent = '';
        apply.disabled = false;
    });
    apply.addEventListener('click', async event => {
        if (!event.isTrusted || select.disabled) return;
        const target = select.value;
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
