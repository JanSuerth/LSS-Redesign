    function firstResponderVehicleTypes() {
        const types = getSetting(firstResponderTypesKey, []);
        return new Set(Array.isArray(types) ? types.filter(id => Number.isSafeInteger(id) && id >= 0) : []);
    }

    function firstResponderHotkey() {
        const key = getSetting(firstResponderHotkeyKey, '');
        return typeof key === 'string' && /^[a-z0-9]$/u.test(key) ? key : '';
    }

    /**
     * Mounts the First Responder buttons and returns their teardown.
     * @param {{ host?: HTMLElement, compact?: boolean }} [options] the SimModus window passes its action bar: the
     *     buttons then show an icon with a short label, and the game's dispatch controls, which that window keeps
     *     hidden, still count.
     */
    function mountFirstResponder(options = {}) {
        const bar = options.host ?? document.getElementById('container_navbar_alarm');
        if (!bar || !document.querySelector('#alert_btn, .alert_next, .alert_next_alliance, #mission_next_mission_btn')) return;

        const labels = firstResponderLabels(gameTextLanguage());
        const actions = document.createElement(options.compact ? 'span' : 'div');
        actions.className = 'lssw-first-responder';
        const alarm = createButton(labels.alarm);
        const share = createButton(labels.share);
        if (options.compact) {
            actions.className = 'lssw-first-responder sm-frg';
            const flash = () => simIcon('lightning-fill');
            alarm.className = 'sm-btn sm-fr';
            alarm.replaceChildren(flash(), 'FR');
            share.className = 'sm-btn sm-fr sm-sq';
            share.replaceChildren(flash(), simIcon('users-three'));
            for (const [button, label] of [[alarm, labels.alarm], [share, labels.share]]) {
                button.setAttribute('aria-label', label);
                button.title = label;
            }
        }
        const status = document.createElement('span');
        status.id = 'lssw-first-responder-status';
        const sharedMark = document.createElement('span');
        sharedMark.textContent = '✓ ';
        sharedMark.setAttribute('aria-hidden', 'true');
        if (!options.compact) share.prepend(sharedMark);
        share.setAttribute('aria-describedby', status.id);
        actions.append(alarm, share, status);
        bar.append(actions);

        const shareState = () => document.getElementById('new_mission_reply') ? 'shared'
            : document.querySelector('#mission_alliance_share_btn, .alert_next_alliance') ? 'available' : 'unavailable';
        const renderShare = () => {
            const state = shareState();
            share.disabled = state === 'unavailable';
            sharedMark.hidden = state !== 'shared';
            share.toggleAttribute('data-shared', state === 'shared');
            status.textContent = state === 'shared' ? labels.shared : state === 'unavailable' ? labels.unavailable : '';
            // The check mark carries the visible state. Keep its description available to screen readers.
            status.hidden = state !== 'unavailable';
            if (options.compact) status.className = 'sm-vh';
        };
        renderShare();

        const visible = element => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        // The SimModus window keeps the game's controls in the page but out of sight.
        const usable = element => options.compact || visible(element);

        // One press may cause one native action. The game loads a new page after it, so further presses on this
        // page are ignored until then; otherwise quick repeated presses select and dispatch several vehicles.
        let acted = false;
        const onPageShow = event => { if (event.persisted) acted = false; };
        window.addEventListener('pageshow', onPageShow);

        function dispatch(wantsShare) {
            if (acted) return;
            const state = shareState();
            if (wantsShare && state === 'unavailable') return;

            const types = firstResponderVehicleTypes();
            const vehicle = document.querySelector('#missionH1 .glyphicon-user') ? undefined
                : [...document.querySelectorAll('input.vehicle_checkbox[vehicle_type_id]:enabled:not(:checked)')]
                    // As in FirstResponderReloaded, a vehicle hidden by the category tab or the search still counts.
                .find(node => {
                        const id = node.getAttribute('vehicle_type_id');
                        return /^\d+$/u.test(id) && types.has(Number(id));
                    });
            if (!(vehicle instanceof HTMLInputElement)) {
                const next = document.getElementById('mission_next_mission_btn');
                if (next) {
                    acted = true;
                    next.click();
                }
                return;
            }

            const selector = wantsShare && state === 'available' ? '.alert_next_alliance'
                : getSetting(firstResponderModeKey, 'alarmNext') === 'alarm' ? '#alert_btn' : '.alert_next';
            acted = true;
            vehicle.click();
            // The game's checkbox handler updates the selection and may enable its dispatch controls.
            if (!vehicle.checked) return;
            const control = [...document.querySelectorAll(selector)].find(node =>
                !node.matches(':disabled, .disabled, [aria-disabled="true"]') && usable(node));
            if (control instanceof HTMLElement) control.click();
        }

        alarm.addEventListener('click', event => { if (event.isTrusted && !event.defaultPrevented) dispatch(false); });
        share.addEventListener('click', event => { if (event.isTrusted && !event.defaultPrevented) dispatch(true); });
        const onKey = event => {
            if (!event.isTrusted || event.defaultPrevented || event.repeat || event.isComposing ||
                event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (event.target instanceof Element && (event.target.closest('input, textarea, select') ||
                event.target instanceof HTMLElement && event.target.isContentEditable)) return;
            if (event.key.toLowerCase() !== firstResponderHotkey() || !visible(alarm)) return;
            event.preventDefault();
            dispatch(false);
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            window.removeEventListener('pageshow', onPageShow);
            actions.remove();
        };
    }

