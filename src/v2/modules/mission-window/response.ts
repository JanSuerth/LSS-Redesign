// The game supplies a switch beside its hidden field on editions such as NL and US.
// Start the fallback at the same form position before the layout moves any panels.
import type { Text } from './types.ts';

export function responseControl(doc: Document, t: Text, form: HTMLElement, move: (node: HTMLElement, host: HTMLElement) => void) {
    const box = doc.createElement('div');
    box.className = 'mw-response';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', t('response.label'));
    let native = doc.getElementById('sonderrechte_switch');
    let mounted = false;
    let own: HTMLInputElement | undefined;
    const toggle = Object.assign(doc.createElement('button'), { type: 'button', className: 'btn btn-xs' });
    toggle.textContent = t('response.toggle');
    const field = () => form.querySelector<HTMLInputElement>('input[name="sonderrechte"]:not([data-mw-response])');

    function draw() {
        const input = field();
        if (input) own?.remove();
        const on = input ? input.value !== '0' : !own?.isConnected;
        toggle.disabled = !!input;
        toggle.setAttribute('aria-pressed', String(on));
        toggle.title = (on ? t('response.siren') : t('response.noSiren')) + ' · ' + t('response.hint');
    }
    toggle.addEventListener('click', event => {
        if (!event.isTrusted || field()) return;
        if (own?.isConnected) own.remove();
        else {
            own = Object.assign(doc.createElement('input'), { type: 'hidden', name: 'sonderrechte', value: '0' });
            own.dataset.mwResponse = '';
            form.append(own);
        }
        draw();
    });

    const observer = new MutationObserver(records => {
        if (!records.some(record => record.type === 'attributes'
            || [...record.addedNodes, ...record.removedNodes].some(node => node instanceof Element
                && (node.matches('input[name="sonderrechte"], #sonderrechte_switch') || node.querySelector('input[name="sonderrechte"], #sonderrechte_switch'))))) return;
        native = form.querySelector('#sonderrechte_switch');
        if (!native) return draw();
        observer.disconnect();
        own?.remove();
        toggle.remove();
        if (mounted) move(native, box);
        else box.remove();
    });
    if (!native) {
        box.append(toggle);
        form.prepend(box);
        draw();
        observer.observe(form, { childList: true, subtree: true, attributes: true, attributeFilter: ['value'] });
    }

    return {
        mount(target: HTMLElement) {
            if (mounted) return;
            mounted = true;
            if (native) move(native, box);
            target.append(box);
        },
        restore() {
            observer.disconnect();
            own?.remove();
            box.remove();
        },
    };
}
