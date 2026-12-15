// Response with or without lights and siren for the next dispatch (v1 SimModus, decided for every edition).
// Editions with the game's own switch (NL, US) keep it as the source of truth: a press here clicks it once when the
// state differs. Editions without it (DE) get the hidden `sonderrechte` field the game's server reads, as in v1, and
// only while this control exists. Nothing here submits the form.
import type { Text } from './types.ts';

export function responseControl(doc: Document, t: Text, form: HTMLElement) {
    const box = doc.createElement('div');
    box.className = 'mw-response';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', t('response.label'));
    const toggle = Object.assign(doc.createElement('button'), { type: 'button', className: 'btn btn-default btn-xs' });
    const key = Object.assign(doc.createElement('span'), { className: 'mw-response-key', textContent: 'S' });
    key.setAttribute('aria-hidden', 'true');
    toggle.append(key, Object.assign(doc.createElement('span'), { textContent: t('response.toggle') }));
    box.append(toggle);
    // One field per form, shared by every response control of the layout.
    const ownField = () => form.querySelector<HTMLInputElement>('input[name="sonderrechte"][data-mw-response]') ?? undefined;
    const signal = new AbortController();

    const nativeSwitch = () => doc.getElementById('sonderrechte_switch');
    const nativeInput = () => {
        const input = doc.getElementById('sonderrechte');
        return input instanceof HTMLInputElement ? input : null;
    };
    const on = () => {
        const input = nativeSwitch() ? nativeInput() : ownField() ?? null;
        return input ? input.value !== '0' : true;
    };
    function draw() {
        const value = on();
        toggle.setAttribute('aria-pressed', String(value));
        toggle.title = (value ? t('response.siren') : t('response.noSiren')) + ' · ' + t('response.hint');
    }
    function set(wanted: boolean) {
        const native = nativeSwitch();
        if (native) {
            if (on() !== wanted) native.click();
        } else if (!wanted && !ownField()) {
            const own = Object.assign(doc.createElement('input'), { type: 'hidden', name: 'sonderrechte', value: '0' });
            own.dataset.mwResponse = '';
            form.append(own);
        } else if (wanted) {
            ownField()?.remove();
        }
        draw();
        // The game updates its own field after its handler runs.
        requestAnimationFrame(draw);
    }
    toggle.addEventListener('click', event => { if (event.isTrusted) set(!on()); }, { signal: signal.signal });
    // A press on the game's own switch changes its field without a mutation; read it after the handler.
    doc.addEventListener('click', event => {
        if (event.target instanceof Element && event.target.closest('#sonderrechte_switch')) requestAnimationFrame(draw);
    }, { signal: signal.signal, capture: true });
    draw();

    return {
        node: box,
        restore() {
            signal.abort();
            ownField()?.remove();
            box.remove();
        },
    };
}
