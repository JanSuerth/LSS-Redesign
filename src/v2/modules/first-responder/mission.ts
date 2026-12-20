// The First Responder buttons in the mission window's alarm bar (#85), ported from v1's native window variant. They
// are our own buttons in the game's Bootstrap classes, so the skins draw them like the game's controls.
//
// Hard rule (#85, docs/RULES.md): one deliberate press triggers at most one native dispatch. A press selects one
// matching vehicle and clicks one dispatch control, or, without a matching vehicle, only "next mission". The game
// loads a new page after it, so every further press on this page is ignored until then.
import { storeFor } from '../../core/storage.ts';
import { wordsFor } from '../../core/words.ts';
import { hotkeyOf, modeKey, hotkeyKey, modeOf, typesKey, typesOf } from './settings.ts';

const css = `
#container_navbar_alarm > .lssr-first-responder { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 8px;
    min-inline-size: 0; max-inline-size: 100%; margin: 0 0 0 8px; vertical-align: middle; }
#container_navbar_alarm:has(> .container-fluid) > .lssr-first-responder { display: flex; margin: 0 10px 6px; }
.lssr-first-responder > button { max-inline-size: 100%; white-space: normal; overflow-wrap: anywhere; }
.lssr-first-responder > button[data-shared] { border-color: var(--lssr-success, #3c763d); }
.lssr-first-responder > button:disabled { cursor: default; }
.lssr-fr-warning { white-space:normal; flex-basis:100%; min-width:0; overflow-wrap:anywhere; font-size:12px; }
.lssr-fr-warning:empty { display:none; }
.lssr-first-responder-status { font-size: 12px; opacity: .8; }
`;

/**
 * Mounts the buttons on a mission page with the game's alarm bar and dispatch controls.
 */
export function mountFirstResponder(doc: Document) {
    const bar = doc.getElementById('container_navbar_alarm');
    if (!bar || !doc.querySelector('#alert_btn, #mission_alarm_btn, .alert_next, .alert_next_alliance, #mission_next_mission_btn')) return;
    const store = storeFor(doc.location?.hostname ?? location.hostname);
    const t = wordsFor(doc, 'firstResponder');
    const style = Object.assign(doc.createElement('style'), { id: 'lssr-first-responder-style', textContent: css });
    doc.head.append(style);

    const button = (text: string) => Object.assign(doc.createElement('button'), { type: 'button', className: 'btn btn-default btn-sm', textContent: text });
    const actions = Object.assign(doc.createElement('div'), { className: 'lssr-first-responder' });
    const alarm = button(t('alarmButton'));
    const share = button(t('shareButton'));
    const status = Object.assign(doc.createElement('span'), { id: 'lssr-first-responder-status', className: 'lssr-first-responder-status' });
    const sharedMark = Object.assign(doc.createElement('span'), { textContent: '✓ ' });
    sharedMark.setAttribute('aria-hidden', 'true');
    share.prepend(sharedMark);
    share.setAttribute('aria-describedby', status.id);
    actions.append(alarm, share, status);
    bar.append(actions);

    // Sharing works only through the game's combined control; the share link alone is never pressed.
    const shareState = () => (doc.getElementById('new_mission_reply') ? 'shared'
        : doc.querySelector('.alert_next_alliance') ? 'available' : 'unavailable');
    const state = shareState();
    share.disabled = state === 'unavailable';
    sharedMark.hidden = state !== 'shared';
    share.toggleAttribute('data-shared', state === 'shared');
    status.textContent = state === 'shared' ? t('shared') : state === 'unavailable' ? t('unavailable') : '';
    // The check mark carries the visible state; its description stays available to screen readers.
    status.hidden = state !== 'unavailable';

    const visible = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

    // One press may cause one native action. The game loads a new page after it, so further presses on this page are
    // ignored until then; otherwise quick repeated presses would select and dispatch several vehicles.
    let acted = false;
    let pending: HTMLInputElement | undefined;
    const warning = doc.createElement('span');
    warning.className = 'lssr-fr-warning';
    warning.setAttribute('role', 'status');
    actions.append(warning);
    addEventListener('pageshow', event => {
        if (event.persisted) acted = false;
    });

    function dispatch(wantsShare: boolean) {
        if (acted || doc.querySelector('dialog:modal')) return;
        const now = shareState();
        if (wantsShare && now === 'unavailable') return;

        const types = typesOf(store.get(typesKey));
        // Already involved: no vehicle. As in FirstResponderReloaded, a vehicle hidden by the category tab or the
        // search still counts.
        warning.textContent = '';
        const matches = doc.querySelector('#missionH1 .glyphicon-user') ? []
            : [...doc.querySelectorAll<HTMLInputElement>('input.vehicle_checkbox[vehicle_type_id]:enabled')].filter(node => {
                const id = node.getAttribute('vehicle_type_id') ?? '';
                return /^\d+$/u.test(id) && types.has(Number(id));
            });
        // A failed attempt may already have selected a vehicle. Reuse it only on a fresh press.
        const retry = pending?.checked && matches.includes(pending) ? pending : undefined;
        const vehicle = retry ?? matches.find(node => !node.checked) ?? matches[0];
        if (!retry && vehicle?.checked && doc.querySelectorAll('input.vehicle_checkbox:enabled:checked').length > 1) {
            warning.textContent = t('reviewSelection');
            return;
        }
        if (!(vehicle instanceof HTMLInputElement)) {
            const next = doc.getElementById('mission_next_mission_btn');
            if (next && !next.matches(':disabled, .disabled, [aria-disabled="true"]')) {
                acted = true;
                next.click();
            }
            return;
        }

        const selector = wantsShare && now === 'available' ? '.alert_next_alliance'
            : modeOf(store.get(modeKey)) === 'alarm' ? '#alert_btn' : '.alert_next';
        // Without a visible control to dispatch with, nothing is selected and the press is not used up.
        const controls = () => {
            const matches = [...doc.querySelectorAll(selector)].filter(visible);
            // SimModus hides the duplicate form submit when the game's own alarm bar is present.
            if (selector !== '#alert_btn' || matches.length) return matches;
            return [...bar!.querySelectorAll('#mission_alarm_btn')].filter(visible);
        };
        if (!controls().length) return;
        acted = true;
        if (!vehicle.checked) vehicle.click();
        // The game's checkbox handler updates the selection and may enable its dispatch controls.
        const control = controls().find(node => !node.matches(':disabled, .disabled, [aria-disabled="true"]'));
        if (!vehicle.checked || !(control instanceof HTMLElement)) {
            pending = vehicle.checked ? vehicle : undefined;
            acted = false;
            return;
        }
        pending = undefined;
        control.click();
    }

    alarm.addEventListener('click', event => {
        if (event.isTrusted && !event.defaultPrevented) dispatch(false);
    });
    share.addEventListener('click', event => {
        if (event.isTrusted && !event.defaultPrevented) dispatch(true);
    });
    doc.addEventListener('keydown', event => {
        if (!event.isTrusted || event.defaultPrevented || event.repeat || event.isComposing
            || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const target = event.target;
        if (target instanceof Element && (target.closest('input, textarea, select')
            || target instanceof HTMLElement && target.isContentEditable)) return;
        const hotkey = hotkeyOf(store.get(hotkeyKey));
        if (!hotkey || event.key.toLowerCase() !== hotkey || doc.querySelector('dialog:modal')
            || (!visible(alarm) && !visible(share))) return;
        // A game edition or another module may advertise a custom binding on this page.
        if ([...doc.querySelectorAll('[aria-keyshortcuts]')].some(node => node !== alarm
            && node.getAttribute('aria-keyshortcuts')?.toLowerCase().split(/\s+/u).includes(hotkey))) return;
        event.preventDefault();
        dispatch(false);
    });
}
