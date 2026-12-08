    const overviewLabelSelectors = ['.map-filters-btn', '#search_input_field_missions', '#missions-sortable-select'];
    const overviewLabels = {
        de: ['Kartenfilter', 'Einsätze suchen', 'Einsätze sortieren', 'Filter', '{enabled} von {total} aktiv', 'Verbandsaktionen', 'Unbearbeitet',
            '{name} erwähnen', 'Privatnachricht an {name}', 'Chat-Töne'],
        en: ['Map filters', 'Search missions', 'Sort missions', 'Filters', '{enabled} of {total} active', 'Alliance actions', 'Unattended',
            'Mention {name}', 'Whisper to {name}', 'Chat sounds'],
        nl: ['Kaartfilters', 'Inzetten zoeken', 'Inzetten sorteren', 'Filters', '{enabled} van {total} actief', 'Teamacties', 'Onbehandeld',
            '{name} vermelden', 'Privébericht aan {name}', 'Chatgeluiden'],
    };
    const missionsOuter = panels[0].node;
    const buildingsOuter = panels.find(({ id }) => id === 'buildings')?.node;
    const filterSelector = '#missions-panel-head .mission_selection[role="button"]';
    const buildingFilterSelector = '#btn-group-building-select > .building_selection[id^="building_selection_"]';
    const chatOuter = panels.find(({ id }) => id === 'chat')?.node;
    // The chat's mention and whisper icons beside each name: the game answers only their mouse clicks.
    const chatActions = [['img.alliance_chat_copy_username', 7], ['a.alliance_chat_private_username:not([href])', 8]];
    const chatActionSelector = chatActions.map(([selector]) => `#mission_chat_messages ${selector}[username]`).join(', ');
    const missionActionsSelector = '.alliance_events_buttons:has(> :is(#btn-alliance-new-mission, #btn-alliance-new-event))';
    let missionActions;
    let missionFilters;
    const ownedOverviewAttributes = new Map();
    const ownedChatAttributes = new Map();
    const chatAccessibility = new MutationObserver(records => syncChatAccessibility(true, records));
    const overviewAccessibility = new MutationObserver(records => {
        const replacedMissionList = missionActions && !missionsOuter.contains(missionActions.marker);
        if (replacedMissionList || records.some(({ target, addedNodes }) => {
            const element = /** @type {Element | null} */ (target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement);
            return !element?.closest('#missions-panel-body, .leaflet-pane, #building_list') ||
                (!missionActions && [...addedNodes].some(node => node.nodeType === Node.ELEMENT_NODE &&
                    (/** @type {Element} */ (node).matches(missionActionsSelector) ||
                        /** @type {Element} */ (node).querySelector(missionActionsSelector))));
        })) syncOverviewAccessibility(documentBody.classList.contains('lssw-tone'), records);
    });

    // The chat icons exposed as buttons answer Enter and Space. They act on release: the game then moves focus to
    // the message field, where a still held or repeating Enter would otherwise send the message.
    let pressedChatAction;
    const chatActionKey = event => {
        const control = ['Enter', ' '].includes(event.key) && !event.defaultPrevented && event.target.closest?.(chatActionSelector);
        return control?.matches('[role="button"]') && documentBody.classList.contains('lssw-tone') ? control : undefined;
    };
    chatOuter?.addEventListener('keydown', event => {
        const control = chatActionKey(event);
        if (!control) return;
        event.preventDefault();
        if (!event.repeat) pressedChatAction = { control, key: event.key };
    });
    chatOuter?.addEventListener('keyup', event => {
        const control = chatActionKey(event);
        const pressed = pressedChatAction;
        pressedChatAction = undefined;
        if (!control || pressed?.control !== control || pressed.key !== event.key) return;
        event.preventDefault();
        control.click();
    });
    chatOuter?.addEventListener('focusout', () => { pressedChatAction = undefined; });

    // Filter links exposed as buttons also answer the Space key, which links ignore.
    buildingsOuter?.addEventListener('keydown', event => {
        const control = event.key === ' ' && !event.defaultPrevented &&
            /** @type {HTMLElement | null} */ (/** @type {Element} */ (event.target).closest?.(buildingFilterSelector));
        if (!control?.matches('a[role="button"]') || !documentBody.classList.contains('lssw-tone')) return;
        event.preventDefault();
        if (!event.repeat) control.click();
    });

    function syncMissionActions(styled) {
        const main = styled && missionsOuter.querySelector('#missions-panel-head > #missions-panel-main');
        // With the search row in place, the actions live in its menu; otherwise right below the mission types.
        const menu = main && missionFilters?.menu;
        const home = menu ?? main?.parentElement;
        if (missionActions && (!main || missionActions.group.parentElement !== home ||
            !missionsOuter.contains(missionActions.marker))) {
            const { group, marker } = missionActions;
            if (missionsOuter.contains(marker)) marker.replaceWith(group);
            else group.remove();
            missionActions = undefined;
        }
        if (!main || missionActions) return;
        const group = missionsOuter.querySelector(`#missions-panel-body ${missionActionsSelector}`);
        if (!group || group.closest('#missions') !== main.closest('#missions')) return;
        // Keep both links under the game's #missions delegate and retain its alliance visibility flag.
        const marker = document.createComment('lssw');
        group.before(marker);
        if (menu) menu.append(group);
        else main.after(group);
        missionActions = { group, marker };
    }

    // A small disclosure for the alliance actions next to the game's speed control.
    function createMissionMenu(labels) {
        const menu = document.createElement('div');
        menu.className = 'lssw-mission-menu';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'lssw-mission-menu-toggle';
        button.setAttribute('aria-expanded', 'false');
        menu.append(button);
        const setOpen = open => {
            menu.toggleAttribute('data-open', open);
            button.setAttribute('aria-expanded', String(open));
        };
        button.addEventListener('click', () => setOpen(!menu.hasAttribute('data-open')));
        menu.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || !menu.hasAttribute('data-open')) return;
            setOpen(false);
            button.focus();
        });
        // Close after choosing an action; the game's own delegate still receives the click. If the chosen
        // action had focus and the game moves it nowhere else, focus returns to the toggle instead of the page.
        menu.addEventListener('click', event => {
            const action = /** @type {Element} */ (event.target).closest('.alliance_events_buttons a');
            if (!action) return;
            const focused = action.contains(document.activeElement);
            setOpen(false);
            if (focused) setTimeout(() => {
                if (button.isConnected && (document.activeElement === document.body || action.contains(document.activeElement))) button.focus();
            });
        });
        menu.addEventListener('focusout', event => {
            if (!menu.contains(/** @type {Node | null} */ (event.relatedTarget)) && event.relatedTarget) setOpen(false);
        });
        const outside = event => {
            if (!menu.isConnected) document.removeEventListener('pointerdown', outside, true);
            else if (!menu.contains(event.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', outside, true);
        button.textContent = '+';
        // The game's own link texts name the button, so every edition gets its own language.
        const name = labels => {
            const actions = [...menu.querySelectorAll('.alliance_events_buttons a')].map(link => link.textContent.trim()).filter(Boolean);
            const text = actions.join(', ') || labels[5];
            if (button.getAttribute('aria-label') !== text) button.setAttribute('aria-label', text);
            if (button.title !== text) button.title = text;
        };
        name(labels);
        return { menu, name, remove() {
            document.removeEventListener('pointerdown', outside, true);
            menu.remove();
        } };
    }

    function syncMissionFilters(styled, labels) {
        const head = styled ? missionsOuter.querySelector('#missions-panel-head') : null;
        const toggle = /** @type {HTMLElement | null | undefined} */ (head?.querySelector('.filters-display-control'));
        const panel = /** @type {HTMLElement | null | undefined} */ (head?.querySelector('#mission-filters-block .mission-filters'));
        if (missionFilters && (missionFilters.toggle !== toggle || missionFilters.panel !== panel || !missionFilters.menu.isConnected)) {
            missionFilters.restore();
            missionFilters = undefined;
        }
        if (!toggle || !panel) return;
        if (!missionFilters) {
            const block = panel.closest('#mission-filters-block');
            const search = head.querySelector('#search_input_field_missions');
            const sort = head.querySelector('#missions-sortable-select')?.closest('.mission-sorting');
            const originals = [];
            const move = (node, place) => {
                const marker = document.createComment('lssw');
                node.before(marker);
                originals.push([node, marker]);
                place(node);
            };
            const searchRow = document.createElement('div');
            searchRow.className = 'lssw-mission-search';
            const main = head.querySelector('#missions-panel-main');
            const actionsMenu = createMissionMenu(labels);
            // Mission types and filters share the framed head; finding and actions follow below it.
            head.after(searchRow);
            if (main && (search || sort)) {
                for (const control of [search, sort]) {
                    if (control) move(control, node => searchRow.append(node));
                }
            }
            // The alliance actions take the right side of the framed head; without it they join the search row.
            if (main) main.after(actionsMenu.menu);
            else searchRow.append(actionsMenu.menu);
            move(toggle, node => block.before(node));
            toggle.classList.add('lssw-filter-toggle');
            const label = document.createElement('span');
            const status = createBadge();
            status.id = 'lssw-mission-filter-count';
            toggle.append(label, status);
            const saved = new Map(['tabindex', 'aria-controls', 'aria-expanded', 'aria-describedby', 'aria-label']
                .map(name => [name, toggle.getAttribute(name)]));
            if (toggle.tabIndex < 0) toggle.tabIndex = 0;
            // The visible label names the toggle (WCAG 2.5.3); the native aria-label returns with restore().
            toggle.removeAttribute('aria-label');
            if (!panel.id) panel.id = 'lssw-mission-filter-options';
            toggle.setAttribute('aria-controls', panel.id);
            toggle.setAttribute('aria-describedby', [saved.get('aria-describedby'), status.id].filter(Boolean).join(' '));
            const onKey = event => {
                if (!['Enter', ' '].includes(event.key) || toggle.matches('button, a[href], input')) return;
                event.preventDefault();
                toggle.click();
            };
            toggle.addEventListener('keydown', onKey);
            missionFilters = { toggle, panel, label, status, menu: actionsMenu.menu, actionsMenu, restore() {
                toggle.removeEventListener('keydown', onKey);
                toggle.classList.remove('lssw-filter-toggle');
                for (const [name, value] of saved) {
                    if (value === null) toggle.removeAttribute(name);
                    else toggle.setAttribute(name, value);
                }
                if (panel.id === 'lssw-mission-filter-options') panel.removeAttribute('id');
                label.remove();
                status.remove();
                for (const [node, marker] of originals) marker.replaceWith(node);
                actionsMenu.remove();
                searchRow.remove();
            } };
        }
        const options = panel.querySelectorAll('.mission_selection:is(.btn-success, .btn-danger):not(.btn-success.btn-danger)');
        const enabled = [...options].filter(option => option.classList.contains('btn-success')).length;
        const { label, status } = missionFilters;
        if (label.textContent !== labels[3]) label.textContent = labels[3];
        const activeText = options.length ? labels[4].replace('{enabled}', enabled).replace('{total}', options.length) : '';
        if (status.textContent !== activeText) status.textContent = activeText;
        status.hidden = !options.length;
        const expanded = String(!panel.hidden && !panel.classList.contains('hidden') && panel.style.display !== 'none');
        if (toggle.getAttribute('aria-expanded') !== expanded) toggle.setAttribute('aria-expanded', expanded);
    }

    // The square speed control shows a symbol per speed group; the exact value stays in the game's text and a tooltip.
    // The game's own label can keep an old value ("…, 0x"), so while the text is hidden the label follows it too.
    const speedMarks = new Map();
    const speedLabels = new Map();
    function syncMissionSpeed(styled) {
        const controls = /** @type {HTMLElement[]} */ (styled ? [...missionsOuter.querySelectorAll('#missions-panel-main .label-speedbutton')] : []);
        for (const [control, ownTitle] of speedMarks) {
            if (controls.includes(control)) continue;
            delete control.dataset.lsswSpeed;
            if (ownTitle !== null && control.title === ownTitle) control.removeAttribute('title');
            speedMarks.delete(control);
        }
        for (const [control, { original, own }] of speedLabels) {
            if (controls.includes(control)) continue;
            if (control.getAttribute('aria-label') === own) {
                if (original === null) control.removeAttribute('aria-label');
                else control.setAttribute('aria-label', original);
            }
            speedLabels.delete(control);
        }
        for (const control of controls) {
            const text = control.textContent.replace(/\s+/gu, ' ').trim();
            const value = Number.parseFloat(text.replace(',', '.'));
            const speed = control.id === 'mission_speed_pause' || control.querySelector('.glyphicon-pause') ? 'pause'
                : Number.isNaN(value) || value === 1 ? 'normal' : value < 1 ? 'slow' : 'fast';
            if (control.dataset.lsswSpeed !== speed) control.dataset.lsswSpeed = speed;
            // The game's label starts with its localized name for the control ("Einsatz-Geschwindigkeit, …").
            const mark = speedLabels.get(control);
            const current = control.getAttribute('aria-label');
            const original = mark && current === mark.own ? mark.original : current;
            const name = original?.split(',')[0].trim();
            const title = name && text ? `${name}: ${text}` : text;
            if (name && text) {
                const label = `${name}, ${text}`;
                if (current !== label) control.setAttribute('aria-label', label);
                speedLabels.set(control, { original, own: label });
            }
            const previous = speedMarks.get(control);
            if (control.hasAttribute('title') && control.title !== previous) {
                speedMarks.set(control, null);
                continue;
            }
            if (title && control.title !== title) control.title = title;
            speedMarks.set(control, title || null);
        }
    }

    // Mission types show only their total. The game writes "unattended/total"; the unattended part is
    // wrapped and hidden, so the text content stays the same for other scripts, and it moves to the tooltip.
    // When a total changes, the type lights up briefly and shows the change (+1, −2, …).
    const missionCounts = new WeakMap();
    const missionCountTimers = new Map();
    const missionTitles = new Map();
    const clearMissionCountChange = control => {
        clearTimeout(missionCountTimers.get(control));
        missionCountTimers.delete(control);
        control.classList.remove('lssw-count-changed');
        delete control.dataset.lsswDelta;
    };
    function syncMissionCounts(styled, labels) {
        const controls = /** @type {HTMLElement[]} */ ([...missionsOuter.querySelectorAll('#missions-panel-main > .mission_selection')]);
        // Editions offer different mission types, so the head grid gets one column per type.
        const head = /** @type {HTMLElement | null} */ (missionsOuter.querySelector('#missions-panel-head'));
        if (styled && controls.length) head?.style.setProperty('--lssw-head-types', String(controls.length));
        else head?.style.removeProperty('--lssw-head-types');
        for (const control of controls) {
            const wrapped = control.querySelector(':scope > .lssw-count-unattended');
            if (!styled) {
                const parts = control.querySelectorAll(':scope > :is(.lssw-count-unattended, .lssw-count-total)');
                for (const part of parts) part.replaceWith(part.textContent);
                if (parts.length) control.normalize();
                clearMissionCountChange(control);
                missionCounts.delete(control);
                continue;
            }
            if (!wrapped) {
                const text = /** @type {Text | undefined} */ ([...control.childNodes].find(node => node.nodeType === Node.TEXT_NODE &&
                /\d+\s*\/\s*\d+/u.test(/** @type {Text} */ (node).data)));
                const slash = text?.data.indexOf('/');
                if (text && slash > 0) {
                    const total = text.splitText(slash + 1);
                    const part = document.createElement('span');
                    part.className = 'lssw-count-unattended';
                    text.replaceWith(part);
                    part.append(text);
                    total.before(part);
                    // The total gets its own element, so a layout can show it as a count badge.
                    const totalPart = document.createElement('span');
                    totalPart.className = 'lssw-count-total';
                    total.replaceWith(totalPart);
                    totalPart.append(total);
                }
            }
            const [unattended, total] = control.textContent.replace(/\s+/gu, '').match(/(\d+)\/(\d+)/u)?.slice(1) ?? [];
            if (total === undefined) continue;
            // A title the game wrote since our last write becomes the new original.
            const mark = missionTitles.get(control);
            const original = mark && control.getAttribute('title') === mark.own ? mark.original : control.getAttribute('title');
            const name = original || control.getAttribute('aria-label') || '';
            const unattendedName = missionsOuter.querySelector('#mission_select_unattended')?.getAttribute('title') || labels[6];
            const title = `${name ? `${name}: ` : ''}${total} · ${unattendedName}: ${unattended}`;
            if (control.title !== title) control.title = title;
            missionTitles.set(control, { original, own: title });

            const previous = missionCounts.get(control);
            missionCounts.set(control, total);
            // The first value and the game's initial fill are not changes.
            if (previous === undefined || previous === total) continue;
            const delta = Number(total) - Number(previous);
            clearMissionCountChange(control);
            void control.offsetWidth;
            control.dataset.lsswDelta = `${delta > 0 ? '+' : '−'}${Math.abs(delta)}`;
            control.classList.add('lssw-count-changed');
            missionCountTimers.set(control, setTimeout(() => clearMissionCountChange(control), 1300));
        }
        if (styled) return;
        for (const control of missionCountTimers.keys()) clearMissionCountChange(control);
        for (const [control, { original, own }] of missionTitles) {
            if (control.getAttribute('title') === own) {
                if (original === null) control.removeAttribute('title');
                else control.setAttribute('title', original);
            }
            missionTitles.delete(control);
        }
    }

    // The radio lists carry their section names for assistive technology; the visible names come from CSS.
    const radioListLabels = new Map();
    function syncRadioLabels(styled) {
        const lists = [['radio_messages_important', radioLabels[0]], ['radio_messages', radioLabels[1]]];
        for (const [id, label] of lists) {
            const list = document.getElementById(id);
            const owned = radioListLabels.get(id);
            if (owned && (owned.list !== list || !styled)) {
                if (owned.list.getAttribute('aria-label') === owned.label) owned.list.removeAttribute('aria-label');
                radioListLabels.delete(id);
            }
            if (!styled || !list || radioListLabels.has(id) || list.hasAttribute('aria-label')) continue;
            list.setAttribute('aria-label', label);
            radioListLabels.set(id, { list, label });
        }
    }

    // `styled` (the redesign) brings names and states; the Custom list layout arranges the mission list's head.
    function syncOverviewAccessibility(styled, records = overviewAccessibility.takeRecords()) {
        overviewAccessibility.disconnect();
        const labels = overviewLabels[gameTextLanguage()];
        const arranged = documentBody.classList.contains('lssw-list-custom');
        // The SimModus list layout shows the type totals as tab counts, so it splits the counts as well.
        const counted = arranged || documentBody.classList.contains('lssw-list-sim');
        syncMissionFilters(arranged, labels);
        syncMissionActions(arranged);
        missionFilters?.actionsMenu.name(labels);
        syncMissionSpeed(arranged);
        syncMissionCounts(counted, labels);
        for (const { target, attributeName } of records) {
            // External writes take ownership, even if they repeat the current value.
            ownedOverviewAttributes.get(target)?.delete(attributeName);
        }

        const wanted = new Map();
        const want = (control, attribute, value) => {
            if (!wanted.has(control)) wanted.set(control, new Map());
            wanted.get(control).set(attribute, value);
        };
        if (styled) {
            overviewLabelSelectors.forEach((selector, index) => {
                const root = index === 0 ? mapOuter : missionsOuter;
                for (const control of /** @type {NodeListOf<HTMLInputElement>} */ (root.querySelectorAll(selector))) {
                    // The empty search field shows what it searches.
                    if (index === 1 && (!control.hasAttribute('placeholder') || ownedOverviewAttributes.get(control)?.has('placeholder'))) {
                        want(control, 'placeholder', labels[index]);
                    }
                    if (control.matches('[aria-labelledby], [title]') || control.labels?.length ||
                        (index === 0 && (control.innerText?.trim() || control.querySelector('img[alt]:not([alt=""]), svg title')))) continue;
                    want(control, 'aria-label', labels[index]);
                    // The map filter button's picture only repeats the name.
                    for (const image of control.querySelectorAll('img')) want(image, 'alt', '');
                }
            });
            for (const control of missionsOuter.querySelectorAll(filterSelector)) {
                const included = control.classList.contains('btn-success');
                const excluded = control.classList.contains('btn-danger');
                if (included !== excluded) want(control, 'aria-pressed', String(included));
            }
            // The building type filters are links that toggle; as buttons they can say whether a type is shown.
            for (const control of buildingsOuter?.querySelectorAll(buildingFilterSelector) ?? []) {
                const included = control.classList.contains('btn-success');
                if (included === control.classList.contains('btn-danger')) continue;
                const role = control.getAttribute('role');
                if (role !== null && !ownedOverviewAttributes.get(control)?.has('role') && role !== 'button') continue;
                want(control, 'role', 'button');
                want(control, 'aria-pressed', String(included));
            }
        }

        applyOwnedAttributes(ownedOverviewAttributes, wanted);
        if (!styled && !counted) return;
        for (const root of [mapOuter, missionsOuter].filter(Boolean)) {
            overviewAccessibility.observe(root, {
                subtree: true, childList: true, characterData: true,
                attributes: true, attributeFilter: ['class', 'role', 'id', 'for', 'title', 'alt', 'aria-labelledby', 'aria-label', 'aria-pressed'],
            });
        }
        if (buildingsOuter) {
            // The panel's long building list is skipped; a new filter group is noticed and observed in turn.
            overviewAccessibility.observe(buildingsOuter, { subtree: true, childList: true });
            const buildingFilters = buildingsOuter.querySelector('#btn-group-building-select');
            if (buildingFilters) {
                overviewAccessibility.observe(buildingFilters, {
                    subtree: true, attributes: true, attributeFilter: ['class', 'role', 'aria-pressed'],
                });
            }
        }
        overviewAccessibility.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    // Writes the wanted attributes and removes the layout's own ones that are no longer wanted. An attribute someone
    // else set is left alone until it is gone again.
    function applyOwnedAttributes(owned, wanted) {
        for (const [control, attributes] of owned) {
            for (const attribute of attributes) {
                if (wanted.get(control)?.has(attribute)) continue;
                control.removeAttribute(attribute);
                attributes.delete(attribute);
            }
            if (!attributes.size) owned.delete(control);
        }
        for (const [control, attributes] of wanted) {
            for (const [attribute, value] of attributes) {
                const mine = owned.get(control);
                if (!mine?.has(attribute) && control.hasAttribute(attribute)) continue;
                if (control.getAttribute(attribute) !== value) control.setAttribute(attribute, value);
                if (mine) mine.add(attribute);
                else owned.set(control, new Set([attribute]));
            }
        }
    }

    // The chat keeps its own observer: new messages arrive often and concern nothing else in the overview.
    function syncChatAccessibility(styled, records = chatAccessibility.takeRecords()) {
        chatAccessibility.disconnect();
        if (!chatOuter) return;
        for (const { target, attributeName } of records) ownedChatAttributes.get(target)?.delete(attributeName);
        const gameLanguage = document.documentElement.lang.toLowerCase().split(/[-_]/)[0];
        const labels = Object.hasOwn(overviewLabels, gameLanguage) ? overviewLabels[gameLanguage] : overviewLabels[language];
        const wanted = new Map();
        const want = (control, attribute, value) => {
            if (!wanted.has(control)) wanted.set(control, new Map());
            wanted.get(control).set(attribute, value);
        };
        if (styled) {
            for (const [selector, label] of chatActions) {
                for (const control of chatOuter.querySelectorAll(`#mission_chat_messages ${selector}`)) {
                    const name = control.getAttribute('username')?.trim();
                    const role = control.getAttribute('role');
                    if (!name || role !== null && !ownedChatAttributes.get(control)?.has('role') && role !== 'button') continue;
                    want(control, 'role', 'button');
                    want(control, 'tabindex', '0');
                    want(control, 'aria-label', labels[label].replace('{name}', () => name));
                    // The whisper icon's picture repeats the button it sits in.
                    for (const icon of control.matches('a') ? control.querySelectorAll(':scope > img') : []) want(icon, 'alt', '');
                }
            }
            // The sound menu's picture is that button's only content.
            const sound = chatOuter.querySelector('#chat_panel_heading .dropdown-toggle');
            const soundIcon = sound && !sound.textContent.trim() && sound.querySelector(':scope > img:only-child');
            if (soundIcon) want(soundIcon, 'alt', labels[9]);
        }
        applyOwnedAttributes(ownedChatAttributes, wanted);
        if (!styled) return;
        chatAccessibility.observe(chatOuter, {
            subtree: true, childList: true,
            attributes: true, attributeFilter: ['class', 'role', 'tabindex', 'aria-label', 'alt', 'username', 'href'],
        });
        chatAccessibility.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    // The mission list's layout and design (issue #146). Says whether the custom arrangement changed.
    let stopSimMissionList;
    function syncListClasses() {
        const own = !legacyActive;
        const layout = own ? optionValue('missionList') : 'standard';
        const arranged = layout === 'custom';
        const sim = layout === 'sim';
        const design = own && areaOn('redesign') ? optionValue('missionListDesign') : 'standard';
        const changed = documentBody.classList.contains('lssw-list-custom') !== arranged ||
            documentBody.classList.contains('lssw-list-sim') !== sim;
        // The SimModus layout leaves before the Custom arrangement returns, and the Custom arrangement leaves before
        // the SimModus layout moves the head's nodes: both put the same native nodes in places of their own.
        if (!sim && stopSimMissionList) {
            stopSimMissionList();
            stopSimMissionList = undefined;
        }
        documentBody.classList.toggle('lssw-list-custom', arranged);
        documentBody.classList.toggle('lssw-list-sim', sim);
        documentBody.classList.toggle('lssw-list-grouped', sim && optionOn('missionListGroups'));
        documentBody.classList.toggle('lssw-list-compact', sim && optionValue('missionListDensity') === 'compact');
        documentBody.classList.toggle('lssw-list-look', design === 'custom');
        // The SimModus layout takes its colours from the design's skin tokens, so it needs them for every design.
        if (design === 'sim' || sim) documentBody.dataset.lsswListDesign = design;
        else delete documentBody.dataset.lsswListDesign;
        if (changed) syncOverviewAccessibility(documentBody.classList.contains('lssw-tone'));
        if (sim) stopSimMissionList ??= mountSimMissionList(missionsOuter);
        return changed;
    }

    let stopOverviewNeeds;
    let stopNavbarNames;
    let stopMissionCardNames;
    function syncFeatures() {
        const styled = documentBody.classList.contains('lssw-ui');
        if (styled && navbar) stopNavbarNames ??= mountNavbarNames(navbar);
        else if (stopNavbarNames) {
            stopNavbarNames();
            stopNavbarNames = undefined;
        }
        syncSettingControls();
        const tone = documentBody.classList.contains('lssw-tone');
        syncListClasses();
        const cards = documentBody.classList.contains('lssw-list-look') && !documentBody.classList.contains('lssw-list-sim') &&
            optionOn('missionCards');
        documentBody.classList.toggle('lssw-mission-cards', cards);
        const sections = styled && optionOn('missionCardSections');
        documentBody.classList.toggle('lssw-card-sections', sections);
        if (sections) stopOverviewNeeds ??= mountOverviewNeeds(missionsOuter);
        else if (stopOverviewNeeds) {
            stopOverviewNeeds();
            stopOverviewNeeds = undefined;
        }
        documentBody.classList.toggle('lssw-game-buttons', tone && optionOn('gameButtons'));
        if (styled) stopMissionCardNames ??= mountMissionCardNames(missionsOuter);
        else if (stopMissionCardNames) {
            stopMissionCardNames();
            stopMissionCardNames = undefined;
        }
    }

    // The switches and choices show what is stored. An option is off limits while its area is off; one that builds on
    // another option or choice says so while that is not in effect.
    function syncSettingControls() {
        for (const [area, toggle] of settings.areaToggles) toggle.checked = areaOn(area);
        for (const [id, { toggle, note, describeNeed }] of settings.optionToggles) {
            const option = optionById.get(id);
            const areaActive = areaOn(option.area);
            const blocked = describeNeed();
            if (toggle instanceof HTMLSelectElement) toggle.value = optionChoice(id);
            else toggle.checked = optionChecked(id);
            toggle.disabled = !areaActive;
            if (note) {
                note.hidden = !areaActive || !blocked;
                if (note.hidden) toggle.removeAttribute('aria-describedby');
                else toggle.setAttribute('aria-describedby', note.id);
            }
        }
    }

    // Keeps attributes the layout adds to the game's markup while the game changes it. `collect(want)` names each
    // wanted attribute and is asked again after every change. An attribute someone else writes becomes theirs, even
    // with the same value; stopping removes only the layout's own.
    function mountOwnedAttributes(targets, collect, attributeFilter, { onResize = false } = {}) {
        const owned = new Map();
        const release = records => {
            for (const { type, target, attributeName } of records) {
                if (type === 'attributes') owned.get(target)?.delete(attributeName);
            }
        };
        const apply = wanted => {
            for (const [element, attributes] of owned) {
                for (const attribute of attributes) {
                    if (wanted.get(element)?.has(attribute)) continue;
                    element.removeAttribute(attribute);
                    attributes.delete(attribute);
                }
                if (!attributes.size) owned.delete(element);
            }
            for (const [element, attributes] of wanted) {
                for (const [attribute, value] of attributes) {
                    const mine = owned.get(element) ?? new Set();
                    if (!mine.has(attribute) && element.hasAttribute(attribute)) continue;
                    if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
                    owned.set(element, mine.add(attribute));
                }
            }
        };
        const sync = records => {
            observer.disconnect();
            release(records);
            try {
                const wanted = new Map();
                collect((element, attribute, value) => wanted.set(element, (wanted.get(element) ?? new Map()).set(attribute, value)));
                apply(wanted);
            } finally {
                for (const target of targets) {
                    observer.observe(target, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter });
                }
            }
        };
        const observer = new MutationObserver(sync);
        sync([]);
        // Names that depend on what is shown are checked again when a breakpoint may have changed it.
        let frame = 0;
        const resized = () => {
            frame ||= requestAnimationFrame(() => {
                frame = 0;
                sync(observer.takeRecords());
            });
        };
        if (onResize) window.addEventListener('resize', resized);
        return () => {
            window.removeEventListener('resize', resized);
            cancelAnimationFrame(frame);
            // Writes still waiting in the observer were someone else's; they must not be removed with the layout's.
            release(observer.takeRecords());
            observer.disconnect();
            apply(new Map());
        };
    }

    // The game's top bar shows its pictures without text: the logo, the credit and coin icons whose links show only a
    // number, and icons beside a label. The daily reward button has its label only at phone width.
    function mountNavbarNames(bar) {
        /** @type {Array<[RegExp, string]>} */
        const currencies = [[/\/credits$/u, 'Credits'], [/\/coins$/u, 'Coins']];
        // A link whose label is shown only at phone width, and that has no named picture, is named with that label.
        const hiddenLabel = link => {
            if (!(link instanceof HTMLElement)) return '';
            const text = link.textContent.replace(/\s+/gu, ' ').trim();
            const named = link.matches('[aria-labelledby], [title]:not([title=""])') ||
                link.querySelector('img[alt]:not([alt=""]), svg title, [aria-label]:not([aria-label=""]), [aria-labelledby]');
            return text && !named && !link.innerText.trim() ? text : '';
        };
        return mountOwnedAttributes([bar], want => {
            // The logo names the game as the page title does.
            const brand = document.title.split(/\s+[-–|]\s+/u)[0].trim() || location.hostname.replace(/^www\./u, '');
            for (const image of bar.querySelectorAll('img')) {
                const link = image.closest('a:not(svg a)');
                const href = link?.getAttribute('href') ?? '';
                const currency = image.matches('.navbar-icon') && currencies.find(([pattern]) => pattern.test(href))?.[1];
                const label = link ? hiddenLabel(link) : '';
                if (currency) want(image, 'alt', currency);
                else if (link?.matches('.navbar-brand')) want(image, 'alt', brand);
                else if ((link ?? image.parentElement)?.innerText?.trim()) want(image, 'alt', '');
                else if (label) {
                    want(image, 'alt', '');
                    want(link, 'aria-label', label);
                }
            }
            for (const link of bar.querySelectorAll('a:not(svg a, :has(img))')) {
                const label = hiddenLabel(link);
                if (label) want(link, 'aria-label', label);
            }
        }, ['class', 'style', 'src', 'href', 'alt', 'title', 'aria-label', 'aria-labelledby'], { onResize: true });
    }

    function applyMode() {
        nativeWindows = documentBody.classList.contains('bigMap');
        legacyActive = Boolean(document.querySelector(legacy));
        // Redesign recolours the game's panels; the layout only needs our tokens for the sidebar around them.
        const redesign = areaOn('redesign') && !legacyActive;
        const mapLayout = optionOn('mapLayout');
        const styled = (redesign || areaOn('layout')) && !legacyActive;
        documentBody.classList.toggle('lssw-ui', styled);
        documentBody.classList.toggle('lssw-tone', redesign);
        syncListClasses();
        // Names and states that go with the restyled lists follow the redesign.
        syncOverviewAccessibility(redesign);
        syncChatAccessibility(redesign);
        syncRadioLabels(redesign);
        setPressed(settings.modeButtons, legacyMode());
        syncFeatures();
        const hint = !mapLayout ? '' : legacyActive ? strings.legacyLayout
            : nativeWindows ? strings.windowDesign : !desktop.matches ? strings.narrowScreen : '';
        settings.hint.hidden = !hint;
        settings.hint.textContent = hint;
        if (styled && mapLayout && desktop.matches && !nativeWindows) {
            if (!workspace) mount();
        } else {
            unmount();
        }
    }

    document.addEventListener('click', event => {
        if (!(event.target instanceof Element)) return;
        const { view } = settings;
        if (!workspace && view.open && !view.contains(event.target)) view.open = false;
        // Normale Klicks auf die vorhandenen Verbandsfunktionen dürfen das passende Panel zeigen.
        // Hatte die Aktion den Fokus, wandert er auf den Gebäude-Tab, statt mit dem Menü zu verschwinden.
        const allianceAction = event.target.closest('#btn-alliance-new-mission, #btn-alliance-new-event');
        if (allianceAction) selectPanel('buildings', allianceAction.contains(document.activeElement));
    });
    desktop.addEventListener('change', applyMode);
    window.addEventListener('resize', () => { if (workspace) scheduleDimensions(); }, { passive: true });
    const layoutChanges = new MutationObserver(records => {
        const headChanged = records.some(record => record.target === document.head);
        if (documentBody.classList.contains('bigMap') !== nativeWindows ||
            (headChanged && Boolean(document.querySelector(legacy)) !== legacyActive)) {
            applyMode();
        }
    });
    layoutChanges.observe(documentBody, { attributes: true, attributeFilter: ['class'] });
    layoutChanges.observe(document.head, { childList: true });
    // Another tab or window may change a setting; the area switches and the map layout change what is mounted.
    for (const id of settings.optionToggles.keys()) {
        if (id !== 'mapLayout') addValueChangeListener(settingKey(optionById.get(id).key), syncFeatures);
    }
    for (const key of [modeKey, mapLayoutKey, ...settingAreas.map(areaKey)]) {
        if (key === modeKey || optionSettings) addValueChangeListener(settingKey(key), applyMode);
    }
    if (languageSetting) addValueChangeListener(settingKey(languageKey), applyLanguage);
    addValueChangeListener(settingKey(widthKey), () => {
        const saved = getSetting(widthKey, 'standard');
        sidebarWidth = widths.includes(saved) ? saved : 'standard';
        if (workspace) workspace.shell.dataset.width = sidebarWidth;
        setPressed(settings.widthButtons, sidebarWidth);
    });
    applyMode();

