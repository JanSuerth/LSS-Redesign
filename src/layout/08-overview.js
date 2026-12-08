    const desktop = matchMedia('(min-width: 992px)');
    const modes = viewModes;
    const widths = ['narrow', 'standard', 'wide'];
    const legacy = '#lss-layout-01, #lssm_layout01_menu, #lss-redesign-01, .lssmv3-redesign-01';
    const storedWidth = getSetting(widthKey, 'standard');
    let sidebarWidth = widths.includes(storedWidth) ? storedWidth : 'standard';
    let active = panels[0].id;
    /** @type {any} */
    let workspace;
    let scheduled = 0;
    let lastMapSize;
    let nativeWindows;
    let legacyActive;
    const navbar = document.getElementById('col_navbar_holder');
    // Text setters of our own interface, run again when the player changes its language.
    const localized = [];
    function localize(update) {
        update();
        localized.push(update);
    }
    const settings = createSettings();

    function applyLanguage() {
        const choice = languageChoice();
        setPressed(settings.languageButtons, choice);
        const next = chosenLanguage();
        if (next === language) return;
        language = next;
        strings = translations[language];
        for (const update of localized) update();
        if (workspace) localizeTabs(workspace);
        applyMode();
    }

    // The view modes stay as presets for the Tampermonkey menu: the map layout turns every area on, Restyle only
    // keeps the redesign without the layout, and the original view turns every area off.
    function setMode(next) {
        const view = currentView();
        if (next === 'layout') storeView({ redesign: true, layout: true, features: true, mapLayout: true });
        else if (next === 'appearance') storeView({ ...view, redesign: true, layout: false });
        else storeView({ redesign: false, layout: false, features: false, mapLayout: view.mapLayout });
        applyMode();
    }

    /** Changes areas or the map layout from the settings. */
    function changeView(change) {
        storeView({ ...currentView(), ...change });
        applyMode();
    }

    // Das Menü bleibt auch bei abgeschalteter Optik verfügbar und folgt einem Sprachwechsel.
    const menuIds = new Map();
    localize(() => {
        for (const option of modes) {
            const id = registerMenuCommand(`${strings.view} · ${strings[option]}`, () => setMode(option), option, menuIds.get(option));
            menuIds.set(option, id);
        }
    });

    function updateDimensions() {
        scheduled = 0;
        if (workspace) {
            const top = Math.max(0, Math.round(workspace.shell.getBoundingClientRect().top + scrollY));
            workspace.shell.style.setProperty('--lssw-top', `${top}px`);
            // Auch prüfen, wenn der Kartenrahmen wegen des ausgekoppelten Fensters weggeklappt ist.
            const outerHidden = mapOuter.hidden || mapOuter.style.display === 'none';
            const mapHidden = mapElement.hidden || mapElement.style.display === 'none';
            const restoreInSlot = mapOuter.contains(document.getElementById('restore_map'));
            const mapAway = outerHidden || (mapHidden && !restoreInSlot);
            workspace.shell.classList.toggle('lssw-map-away', mapAway);
        }
        const width = mapElement.clientWidth;
        const height = mapElement.clientHeight;
        if (!width || !height) {
            lastMapSize = undefined;
            return;
        }
        const size = `${width}×${height}`;
        if (size === lastMapSize) return;
        lastMapSize = size;

        // Leaflet benötigt nach einer Änderung seines Containers eine neue Größenberechnung.
        // MapKit passt sich über seinen Container an.
        const map = getMap();
        if (map?.getContainer?.() === mapElement) map.invalidateSize({ debounceMoveend: true });
    }

    function scheduleDimensions() {
        if (!scheduled) scheduled = requestAnimationFrame(updateDimensions);
    }

    const dimensions = new ResizeObserver(scheduleDimensions);
    const popout = new MutationObserver(scheduleDimensions);

    function tag(element, name, marked) {
        element.classList.add(name);
        marked.push([element, name]);
    }

    function selectPanel(id, focus = false) {
        if (!workspace?.tabs.has(id)) return;
        active = id;
        settings.view.open = id === 'view';
        if (id === 'view') settings.syncSection();
        for (const [key, { button, pane, activity }] of workspace.tabs) {
            const selected = id === key;
            button.setAttribute('aria-selected', String(selected));
            button.tabIndex = selected ? 0 : -1;
            pane.hidden = !selected;
            if (selected) activity?.read();
            if (selected && focus) button.focus();
        }
        // The game loads the vehicle lists of visible buildings when its own window opens or the list scrolls.
        // The tab bypasses that window, so a scroll event lets the game's loader fetch the rows now in view.
        if (id === 'buildings') document.getElementById('building_panel_body')?.dispatchEvent(new Event('scroll'));
    }

    function watchTabActivity(id, panel, button) {
        const chat = id === 'chat';
        const selector = chat ? '#mission_chat_messages > li' : '#radio_messages_important > li';

        // Chat rows can be reinserted by history tools. An important radio row can be
        // replaced by a new request from the same vehicle, so track that row itself.
        const entries = () => new Set(Array.from(panel.querySelectorAll(selector), row =>
            chat && row.id ? row.id : row));
        let previous = entries();
        const unread = new Set();
        const render = () => {
            button.toggleAttribute('data-unread', unread.size > 0);
            if (unread.size) button.setAttribute('aria-description', chat ? strings.unreadChat : strings.unreadRadio);
            else button.removeAttribute('aria-description');
        };
        const observer = new MutationObserver(() => {
            const current = entries();
            if (active !== id) {
                for (const entry of current) {
                    if (!previous.has(entry)) unread.add(chat ? true : entry);
                }
                if (!chat) {
                    for (const entry of unread) {
                        if (!current.has(entry)) unread.delete(entry);
                    }
                }
                render();
            }
            previous = current;
        });
        observer.observe(panel, { childList: true, subtree: true });
        return {
            read() {
                previous = entries();
                unread.clear();
                render();
            },
            refresh: render,
            disconnect: () => observer.disconnect(),
        };
    }

    function localizeTabs({ tablist, tabs }) {
        tablist.lang = language;
        tablist.setAttribute('aria-label', strings.tabs);
        for (const [id, { name, activity }] of tabs) {
            name.data = strings[id];
            activity?.refresh();
        }
    }

    function setPressed(buttons, selected) {
        for (const [option, button] of buttons) {
            const pressed = String(option === selected);
            if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
        }
    }

    function createSettings() {
        const dock = document.createElement('div');
        dock.className = 'lssw-settings-dock';
        const view = document.createElement('details');
        view.className = 'lssw-view';
        const label = document.createElement('summary');
        localize(() => {
            // Settings carry their language in both the sidebar and the fallback dock.
            dock.lang = view.lang = language;
            label.textContent = strings.view;
        });
        const choices = document.createElement('div');
        choices.className = 'lssw-choices';
        // In the sidebar tab the view splits into sections; the dock menu keeps them as one list.
        const subnav = document.createElement('div');
        subnav.className = 'lssw-subnav';
        subnav.setAttribute('role', 'tablist');
        localize(() => { subnav.setAttribute('aria-label', strings.viewSections); });
        const sections = new Map();
        for (const [name, text] of [['settings', 'viewSettings'], ['news', 'viewNews'], ['info', 'viewInfo']]) {
            const tab = document.createElement('button');
            tab.type = 'button';
            tab.id = `lssw-view-tab-${name}`;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-controls', `lssw-view-${name}`);
            localize(() => { tab.textContent = strings[text]; });
            tab.addEventListener('click', () => showSection(name));
            subnav.append(tab);
            const panel = document.createElement('div');
            panel.id = `lssw-view-${name}`;
            panel.className = 'lssw-view-section';
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', tab.id);
            choices.append(panel);
            sections.set(name, { tab, panel });
        }
        const settingsSection = sections.get('settings').panel;
        const newsSection = sections.get('news').panel;
        const infoSection = sections.get('info').panel;
        let section = 'settings';
        function showSection(name, focus = false) {
            section = name;
            choices.dataset.section = name;
            for (const [key, { tab }] of sections) {
                const selected = key === name;
                tab.setAttribute('aria-selected', String(selected));
                tab.tabIndex = selected ? 0 : -1;
                if (selected && focus) tab.focus();
            }
            changelog?.embed(name === 'news' && workspace ? newsSection : null);
        }
        subnav.addEventListener('keydown', event => {
            const names = [...sections.keys()];
            const index = names.indexOf(section);
            const next = {
                ArrowLeft: names[(index + names.length - 1) % names.length],
                ArrowRight: names[(index + 1) % names.length],
                Home: names[0],
                End: names.at(-1),
            }[event.key];
            if (!next) return;
            event.preventDefault();
            showSection(next, true);
        });

        function addGroup(title, options, onSelect, layout = '', name = option => strings[option], parent = settingsSection) {
            const group = document.createElement('fieldset');
            group.className = 'lssw-setting-group';
            const legend = document.createElement('legend');
            localize(() => { legend.textContent = strings[title]; });
            const controls = document.createElement('div');
            if (layout) controls.className = layout;
            const buttons = new Map();
            for (const option of options) {
                const button = document.createElement('button');
                button.type = 'button';
                localize(() => { button.textContent = name(option); });
                button.addEventListener('click', () => onSelect(option));
                controls.append(button);
                buttons.set(option, button);
            }
            group.append(legend, controls);
            parent.append(group);
            return buttons;
        }

        // Installers without area storage keep the three view modes; the areas then follow the chosen mode.
        const modeButtons = optionSettings ? new Map() : addGroup('display', modes, option => {
            const fromDock = !workspace;
            setMode(option);
            if (!workspace) {
                view.open = false;
                label.focus({ preventScroll: true });
            } else if (fromDock) {
                selectPanel('view', true);
            }
        });
        if (!optionSettings) {
            const updateHint = document.createElement('p');
            updateHint.className = 'lssw-view-hint';
            localize(() => { updateHint.textContent = strings[featureSettings ? 'areaSettingsUpdate' : 'featureSettingsUpdate']; });
            settingsSection.append(updateHint);
        }

        /** A checkbox with its visible name. */
        function addToggle(parent, text, onChange, className = '') {
            const control = document.createElement('label');
            control.className = `lssw-feature-toggle ${className}`.trim();
            const toggle = document.createElement('input');
            toggle.type = 'checkbox';
            const name = document.createTextNode('');
            localize(() => { name.data = text(); });
            toggle.addEventListener('change', () => onChange(toggle.checked));
            control.append(toggle, name);
            parent.append(control);
            return toggle;
        }

        // One group per area: its switch, what it covers, and its options. An option's details follow its switch.
        /** @type {Map<string, HTMLInputElement>} */
        const areaToggles = new Map();
        /** @type {Map<string, {toggle: HTMLInputElement | HTMLSelectElement, note?: HTMLElement, describeNeed: () => boolean}>} */
        const optionToggles = new Map();
        const hint = document.createElement('p');
        hint.className = 'lssw-view-hint';
        hint.hidden = true;
        let widthButtons = new Map();
        // The map layout's notice and its sidebar width.
        function addMapLayoutDetails(list) {
            list.append(hint);
            widthButtons = addGroup('width', widths, width => {
                sidebarWidth = width;
                setSetting(widthKey, width);
                if (workspace) workspace.shell.dataset.width = width;
                setPressed(widthButtons, width);
            }, 'lssw-width-options', undefined, list);
        }
        for (const area of settingAreas) {
            const group = document.createElement('fieldset');
            group.className = 'lssw-setting-group lssw-area';
            group.dataset.area = area;
            const legend = document.createElement('legend');
            const about = document.createElement('p');
            about.className = 'lssw-view-hint lssw-area-about';
            about.id = `lssw-area-${area}-about`;
            localize(() => {
                legend.textContent = strings.areas[area].name;
                about.textContent = strings.areas[area].about;
            });
            group.append(legend);
            if (optionSettings) {
                const toggle = addToggle(group, () => strings.areas[area].toggle, checked => changeView({ [area]: checked }),
                    'lssw-area-toggle');
                toggle.setAttribute('aria-describedby', about.id);
                areaToggles.set(area, toggle);
            }
            group.append(about);
            const list = document.createElement('div');
            list.className = 'lssw-area-options';
            group.append(list);
            for (const option of settingOptions) {
                if (option.area !== area || option.available === false || !option.stored || option.hidden) continue;
                let toggle;
                if (option.choices) {
                    const field = createSelectField('lssw-setting-select', () => strings.options[option.id], option.choices,
                        optionChoice(option.id), value => strings.choices[option.id][value], value => {
                            setSetting(option.key, value);
                            // The installer's mission start still reads the older restyle switch.
                            if (option.id === 'missionDesign') setSetting(missionStyleKey, value !== 'standard');
                            syncFeatures();
                        });
                    list.append(field.label);
                    toggle = field.select;
                } else {
                    toggle = addToggle(list, () => strings.options[option.id], checked => {
                        if (option.id === 'mapLayout') changeView({ mapLayout: checked });
                        else {
                            setSetting(option.key, checked);
                            syncFeatures();
                        }
                    });
                }
                // An option that builds on another says so while that one is off. The note names the first unmet need.
                let note;
                if (option.requires) {
                    note = document.createElement('p');
                    note.className = 'lssw-view-hint lssw-option-note';
                    note.id = `lssw-option-${option.id}-note`;
                    note.hidden = true;
                    list.append(note);
                }
                // Names the first need that is not met, in the current language; called on every sync.
                const describeNeed = () => {
                    const unmet = option.requires?.find(requirement => !requirementMet(requirement));
                    if (!note || !unmet) return false;
                    const required = optionById.get(typeof unmet === 'string' ? unmet : unmet.id);
                    const name = typeof unmet === 'string' ? strings.options[unmet]
                        : `${strings.options[unmet.id]}: ${[unmet.value].flat().map(value => strings.choices[unmet.id][value]).join(' / ')}`;
                    note.textContent = strings.optionRequires.replace('{name}', name).replace('{area}', strings.areas[required.area].name);
                    return true;
                };
                if (note) localize(describeNeed);
                optionToggles.set(option.id, { toggle, note, describeNeed });
                if (option.id === 'mapLayout') addMapLayoutDetails(list);
                if (option.id === 'firstResponder') list.append(createFirstResponderSettings(true));
            }
            // Older installers know the map layout only as a view mode and keep its width with the area.
            if (area === 'layout' && !optionSettings) addMapLayoutDetails(list);
            if (area === 'features' && firstResponderSettings && !optionSettings) {
                list.append(createFirstResponderSettings());
            }
            if (list.childElementCount) settingsSection.append(group);
        }
        setPressed(widthButtons, sidebarWidth);
        // Language names stay in their own language, so a player can always find theirs.
        const languageNames = { de: 'Deutsch', en: 'English', nl: 'Nederlands' };
        const languageButtons = languageSetting ? addGroup('language', ['auto', ...uiLanguages], choice => {
            setValue(settingKey(languageKey), choice);
            applyLanguage();
        }, 'lssw-width-options lssw-language-options', choice => languageNames[choice] ?? strings.languageAuto) : new Map();
        for (const [choice, button] of languageButtons) if (choice !== 'auto') button.lang = choice;
        setPressed(languageButtons, languageChoice());
        settingsSection.append(createSettingsTransfer());

        const gameLinks = document.createElement('details');
        gameLinks.className = 'lssw-game-links';
        gameLinks.hidden = true;
        const linksLabel = document.createElement('summary');
        localize(() => { linksLabel.textContent = strings.gameLinks; });
        gameLinks.append(linksLabel);
        infoSection.append(gameLinks);

        const changelogButton = document.createElement('button');
        changelogButton.type = 'button';
        localize(() => { changelogButton.textContent = strings.changelog; });
        changelogButton.className = 'lssw-changelog-open';
        newsSection.append(changelogButton);
        const updateButton = updates && document.createElement('button');
        if (updateButton) {
            updateButton.type = 'button';
            newsSection.append(updateButton);
        }
        const versions = document.createElement('dl');
        versions.className = 'lssw-versions';
        // Installer 1.7.0 hat den ersten Updatekanal eingeführt und übergibt noch keine Versionsnummer.
        /** @type {Array<[string, () => string]>} */
        const versionRows = [
            ['layoutVersion', () => releaseVersion],
            ['installerVersion', () => installerVersion ?? '1.7.0'],
        ];
        const runtime = document.documentElement.dataset.lsswRuntime;
        if (runtime === 'pages' || runtime === 'bundled') {
            versionRows.push(['layoutSource', () => (runtime === 'pages' ? 'GitHub Pages' : strings.bundled)]);
        }
        for (const [name, number] of versionRows) {
            const term = document.createElement('dt');
            const value = document.createElement('dd');
            localize(() => {
                term.textContent = strings[name];
                value.textContent = number();
            });
            versions.append(term, value);
        }
        infoSection.append(versions);

        view.append(label, subnav, choices);
        view.addEventListener('keydown', event => {
            if (workspace || event.key !== 'Escape' || !view.open) return;
            event.preventDefault();
            event.stopPropagation();
            view.open = false;
            label.focus({ preventScroll: true });
        });
        dock.append(view);
        documentBody.append(dock);
        const changelog = setupChangelog(changelogButton, view, label, updateButton, manual => showSection('news', manual));
        showSection('settings');
        const restoreChangelog = () => {
            changelog.restore();
            showSection('settings');
        };
        const syncSection = () => showSection(section);
        const revealSection = node => {
            const part = node.closest('.lssw-view-section');
            if (part) showSection(part.id.replace('lssw-view-', ''));
        };
        return { dock, view, label, syncSection, revealSection, modeButtons, widthButtons, languageButtons, hint, gameLinks, areaToggles, optionToggles,
            restoreChangelog };
    }

    // Type names come from the LSS-Manager vehicle catalog of the edition (#120). /api/vehicles names only the player's own
    // vehicle classes. LSSM has no catalog for the other editions, which then show numbered types.
    const vehicleCatalogLocale = {
        'www.operacni-stredisko.cz': 'cs_CZ', 'www.leitstellenspiel.de': 'de_DE',
        'www.missionchief-australia.com': 'en_AU', 'www.missionchief.co.uk': 'en_GB', 'www.missionchief.com': 'en_US',
        'www.centro-de-mando.es': 'es_ES', 'www.hatakeskuspeli.com': 'fi_FI', 'www.operateur112.fr': 'fr_FR',
        'www.operatore112.it': 'it_IT', 'www.nodsentralspillet.com': 'nb_NO', 'www.meldkamerspel.com': 'nl_NL',
        'www.operatorratunkowy.pl': 'pl_PL', 'www.jogo-operador112.com': 'pt_PT', 'www.larmcentralen-spelet.se': 'sv_SE',
    }[editionHost];

    async function vehicleTypeCatalog() {
        if (!vehicleCatalogLocale) return undefined;
        try {
            const response = await fetch(`https://api.lss-manager.de/${vehicleCatalogLocale}/vehicles`, {
                mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
                signal: AbortSignal.timeout(10000),
            });
            const catalog = response.ok ? await response.json() : undefined;
            return catalog && typeof catalog === 'object' && !Array.isArray(catalog) ? catalog : undefined;
        } catch {
            return undefined;
        }
    }

    /** A labelled select in the view menu. Its texts follow the interface language. */
    function createSelectField(className, title, values, selected, optionName, onChange) {
        const label = document.createElement('label');
        label.className = className;
        const name = document.createTextNode('');
        const select = document.createElement('select');
        for (const value of values) {
            const option = document.createElement('option');
            option.value = value;
            select.append(option);
        }
        localize(() => {
            name.data = title();
            for (const option of select.options) option.textContent = optionName(option.value);
        });
        select.value = selected;
        select.addEventListener('change', () => onChange(select.value));
        label.append(name, select);
        return { label, select };
    }

    /**
     * The First Responder choices. Under its switch, which already shows the name, the group's title is only read
     * out; older installers have no switch and show it.
     * (A div with role="group" named through aria-labelledby crashed Firefox in the type list test.)
     * @param {boolean} [underSwitch]
     */
    function createFirstResponderSettings(underSwitch = false) {
        const group = document.createElement('fieldset');
        group.className = underSwitch ? 'lssw-option-details' : 'lssw-setting-group';
        const legend = document.createElement('legend');
        legend.textContent = 'First Responder';
        group.append(legend);

        function addSelect(key, title, values, selected, optionName) {
            group.append(createSelectField('lssw-first-responder-select', () => strings.firstResponder[title], values, selected,
                optionName, value => setSetting(key, value)).label);
        }

        const mode = getSetting(firstResponderModeKey, 'alarmNext');
        addSelect(firstResponderModeKey, 'mode', ['alarm', 'alarmNext'], mode === 'alarm' ? 'alarm' : 'alarmNext',
            value => strings.firstResponder[value]);
        addSelect(firstResponderHotkeyKey, 'hotkey', ['', ...'abcdefghijklmnopqrstuvwxyz0123456789'], firstResponderHotkey(),
            value => value ? value.toUpperCase() : strings.firstResponder.hotkeyOff);

        const types = document.createElement('details');
        types.className = 'lssw-first-responder-types';
        const summary = document.createElement('summary');
        const status = document.createElement('p');
        status.className = 'lssw-view-hint';
        status.setAttribute('role', 'status');
        const retry = createButton('');
        retry.hidden = true;
        const list = document.createElement('div');
        types.append(summary, status, retry, list);
        group.append(types);

        let state = 'idle';
        let namesMissing = false;
        const renderStatus = () => {
            status.textContent = strings.firstResponder[state === 'ready' && namesMissing ? 'namesMissing' : state] ?? '';
        };
        localize(() => {
            summary.textContent = strings.firstResponder.types;
            retry.textContent = strings.firstResponder.retry;
            renderStatus();
        });

        async function loadTypes() {
            state = 'loading';
            namesMissing = false;
            retry.hidden = true;
            renderStatus();
            try {
                const [response, catalog] = await Promise.all([
                    fetch('/api/vehicles', { mode: 'same-origin', redirect: 'error' }),
                    vehicleTypeCatalog(),
                ]);
                if (!response.ok) throw new Error();
                const fleet = await response.json();
                if (!Array.isArray(fleet)) throw new Error();
                // vehicle_type_caption is the player's own vehicle class, not the type name, and mostly null (#120).
                const captions = new Map();
                for (const vehicle of fleet) {
                    const id = vehicle?.vehicle_type;
                    if (!Number.isSafeInteger(id) || id < 0 || captions.has(id)) continue;
                    const caption = catalog && Object.hasOwn(catalog, id) ? catalog[id]?.caption : undefined;
                    captions.set(id, typeof caption === 'string' && caption.trim() ? caption.trim() : '');
                }
                if (fleet.length && !captions.size) throw new Error();
                namesMissing = [...captions.values()].some(caption => !caption);
                for (const [id, caption] of captions) {
                    if (!caption) captions.set(id, strings.firstResponder.typeNumber.replace('{id}', id));
                }

                const byName = new Intl.Collator(gameTextLanguage(), { numeric: true, sensitivity: 'base' });
                const options = [...captions].sort((a, b) => byName.compare(a[1], b[1]));
                const selected = firstResponderVehicleTypes();
                for (const [id, caption] of options) {
                    const label = document.createElement('label');
                    label.className = 'lssw-feature-toggle';
                    const input = document.createElement('input');
                    input.type = 'checkbox';
                    input.checked = selected.has(id);
                    input.addEventListener('change', () => {
                        const choices = firstResponderVehicleTypes();
                        if (input.checked) choices.add(id);
                        else choices.delete(id);
                        setSetting(firstResponderTypesKey, [...choices]);
                    });
                    label.append(input, caption);
                    list.append(label);
                }
                state = options.length ? 'ready' : 'empty';
            } catch {
                state = 'error';
                retry.hidden = false;
            }
            renderStatus();
        }

        types.addEventListener('toggle', () => {
            if (types.open && state === 'idle') void loadTypes();
        });
        retry.addEventListener('click', () => {
            summary.focus({ preventScroll: true });
            void loadTypes();
        });
        return group;
    }

    function setupChangelog(trigger, view, viewLabel, updateButton, showNews) {
        const panel = document.createElement('aside');
        panel.id = 'lssw-changelog';
        panel.className = 'lssw-changelog';
        panel.hidden = true;
        const header = document.createElement('header');
        header.className = 'lssw-changelog-header';
        const title = document.createElement('h2');
        title.id = 'lssw-changelog-title';
        panel.setAttribute('aria-labelledby', title.id);
        const close = document.createElement('button');
        close.type = 'button';
        header.append(title, close);

        const notes = document.createElement('div');
        notes.className = 'lssw-changelog-notes';
        const older = document.createElement('details');
        const summary = document.createElement('summary');
        older.append(summary);
        const latest = releases[0];
        const lists = new Map();
        for (const release of releases) {
            const section = document.createElement('section');
            const heading = document.createElement('h3');
            heading.textContent = release.version;
            const list = document.createElement('ul');
            lists.set(release, list);
            section.append(heading, list);
            (release === latest ? notes : older).append(section);
        }
        if (releases.length > 1) notes.append(older);
        localize(() => {
            panel.lang = language;
            title.textContent = `LSS-Redesign · ${strings.changelog}`;
            close.textContent = strings.close;
            summary.textContent = strings.olderReleases;
            for (const [release, list] of lists) {
                list.replaceChildren(...release[language].map(change => {
                    const item = document.createElement('li');
                    item.textContent = change;
                    return item;
                }));
            }
        });
        panel.append(header, notes);
        documentBody.append(panel);
        trigger.setAttribute('aria-controls', panel.id);

        function setOpen(open) {
            panel.hidden = !open;
            trigger.setAttribute('aria-expanded', String(open));
        }

        function openChangelog(manual) {
            if (workspace && active === 'view') {
                showNews(manual);
                return;
            }
            if (panel.parentElement !== documentBody) documentBody.append(panel);
            panel.classList.remove('lssw-embedded');
            if (!workspace) view.open = false;
            setOpen(true);
            if (manual) close.focus({ preventScroll: true });
        }

        // The news section of the sidebar tab shows the notes in place, without a close button.
        function embed(target) {
            if (target) {
                if (panel.parentElement !== target) target.append(panel);
                panel.classList.add('lssw-embedded');
                setOpen(true);
            } else if (panel.parentElement !== documentBody) {
                setOpen(false);
                panel.classList.remove('lssw-embedded');
                documentBody.append(panel);
            }
        }

        function dismiss() {
            const restoreFocus = panel.contains(document.activeElement);
            setOpen(false);
            if (restoreFocus) {
                const opener = panel.parentElement === documentBody
                    ? workspace?.tabs.get('view').button ?? viewLabel
                    : trigger;
                opener.focus();
            }
        }

        trigger.addEventListener('click', () => openChangelog(true));
        view.addEventListener('toggle', () => {
            if (view.open && panel.parentElement === documentBody) setOpen(false);
        });
        close.addEventListener('click', dismiss);
        panel.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || panel.classList.contains('lssw-embedded')) return;
            event.preventDefault();
            event.stopPropagation();
            dismiss();
        });

        const seenKey = 'changelogVersion';
        const isNew = getSetting(seenKey, '') !== latest.version;
        setOpen(isNew);
        if (isNew) setSetting(seenKey, latest.version);

        if (updateButton) {
            updateButton.setAttribute('aria-controls', panel.id);
            setupUpdateNotice(updateButton, notes, manual => {
                if (!manual && view.open) return false;
                openChangelog(manual);
                return true;
            });
        }
        return { embed, restore: () => embed(null) };
    }

    function setupUpdateNotice(button, notes, openNotice) {
        const section = document.createElement('section');
        section.className = 'lssw-update-notice';
        section.hidden = true;
        const message = document.createElement('p');
        message.setAttribute('role', 'status');
        const action = document.createElement('div');
        const link = document.createElement('a');
        link.href = updates.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const instructions = document.createElement('p');
        action.append(link, instructions);
        const reload = document.createElement('button');
        reload.type = 'button';
        reload.addEventListener('click', () => location.reload());
        section.append(message, action, reload);
        notes.prepend(section);

        // Der veröffentlichte Paketstand gilt für alle Spieladressen.
        const cacheKey = 'lssw-update-check-v1';
        const seenKey = 'lssw-update-notice-v1';
        const interval = 30 * 60 * 1000;
        const versionPattern = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;
        const localVersion = updates.packageVersion.split('.').map(Number);
        const localLayout = releaseVersion.split('.').map(Number);
        let cached = getValue(cacheKey, null) ?? {};
        let availableLayout;
        let checking = false;
        let manualCheck = false;
        let shown;
        let offered = false;

        function render() {
            const text = strings.update;
            link.textContent = text.install;
            instructions.textContent = text.instructions;
            reload.textContent = text.reload;
            button.textContent = offered ? text.available : text.check;
            if (shown) message.textContent = shown === 'layoutReady' ? text.layoutReady.replace('{version}', availableLayout) : text[shown];
        }
        localize(render);

        function isNewer(version, installed = localVersion) {
            if (typeof version !== 'string' || !versionPattern.test(version)) return false;
            const parts = version.split('.').map(Number);
            const change = parts.findIndex((part, i) => part !== installed[i]);
            return change >= 0 && parts[change] > installed[change];
        }

        function show(state) {
            shown = state;
            render();
            action.hidden = state !== 'available';
            reload.hidden = state !== 'layoutReady';
            section.hidden = false;
        }

        function report(version, manual, layoutFailed = false) {
            const available = isNewer(version);
            offered = Boolean(available || availableLayout);
            render();
            if (available) {
                show('available');
                if (manual || (getValue(seenKey, '') !== version && openNotice(false))) {
                    setValue(seenKey, version);
                }
            } else if (availableLayout) {
                show('layoutReady');
            } else if (manual || !section.hidden) {
                show(layoutFailed ? 'layoutUnavailable' : 'current');
            }
        }

        function check(manual) {
            if (manual) {
                manualCheck = true;
                show('checking');
                openNotice(true);
            }
            if (checking) return;
            checking = true;
            cached = { ...cached, checkedAt: Date.now() };
            setValue(cacheKey, cached);

            let settled = false;
            function finish(version, latestLayout) {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                checking = false;
                if (manualCheck && !manual && updates.onLayoutRelease) {
                    check(true);
                    return;
                }
                if (isNewer(latestLayout, localLayout)) availableLayout = latestLayout;
                if (version) {
                    cached = { ...cached, version };
                    setValue(cacheKey, cached);
                    report(version, manualCheck, manualCheck && latestLayout === null);
                } else if (isNewer(cached.version) || availableLayout) {
                    report(cached.version, manualCheck);
                } else if (manualCheck) {
                    show('unavailable');
                }
                manualCheck = false;
            }

            let request;
            const timer = setTimeout(() => {
                finish();
                request?.abort();
            }, 15000); // Queue plus an in-flight discovery and a fresh check (six seconds each).
            try {
                request = updates.request({
                    url: updates.url,
                    method: 'GET',
                    anonymous: true,
                    redirect: 'error',
                    checkLayout: manual,
                    onload(response) {
                        if (response.status !== 200 || response.finalUrl !== updates.url) {
                            finish(undefined, response.layoutVersion);
                            return;
                        }
                        const header = /^\/\/ ==UserScript==\r?\n([\s\S]*?)^\/\/ ==\/UserScript==/m
                            .exec(response.responseText)?.[1];
                        const version = /^\/\/[ \t]+@version[ \t]+([^\s]+)/m.exec(header ?? '')?.[1];
                        finish(version && versionPattern.test(version) ? version : undefined, response.layoutVersion);
                    },
                    onerror: () => finish(),
                    ontimeout: () => finish(),
                    onabort: () => finish(),
                });
            } catch {
                finish();
            }
        }

        button.addEventListener('click', () => {
            if (isNewer(cached.version) || availableLayout) {
                openNotice(true);
                report(cached.version, true);
            } else {
                check(true);
            }
        });
        updates.onLayoutRelease?.(version => {
            if (!isNewer(version, localLayout)) return;
            availableLayout = version;
            if (!isNewer(cached.version)) {
                report(cached.version, false);
                openNotice(false);
            }
        });

        function checkWhenVisible() {
            if (document.hidden || checking) return;
            cached = getValue(cacheKey, null) ?? {};
            const elapsed = Date.now() - cached.checkedAt;
            if (elapsed >= 0 && elapsed < interval) {
                if (cached.version) report(cached.version, false);
            } else {
                check(false);
            }
        }

        document.addEventListener('visibilitychange', checkWhenVisible);
        checkWhenVisible();
    }

    function mount() {
        const focused = /** @type {HTMLElement | null} */ (document.activeElement);
        const settingsFocused = settings.view.contains(focused);
        const focusedPanel = panels.find(({ node }) => node.contains(focused));
        const shell = document.createElement('div');
        shell.className = 'lssw-workspace';
        shell.dataset.width = sidebarWidth;
        const mapSlot = document.createElement('div');
        mapSlot.className = 'lssw-map-slot';
        const sidebar = document.createElement('div');
        sidebar.className = 'lssw-sidebar';
        const toolbar = document.createElement('div');
        toolbar.className = 'lssw-toolbar';
        const tablist = document.createElement('div');
        tablist.className = 'lssw-tabs';
        tablist.setAttribute('role', 'tablist');

        const footerDivider = document.getElementById('footer_hr');
        const nextToDivider = footerDivider?.nextElementSibling;
        const siteFooter = nextToDivider?.matches('footer.footer') ? nextToDivider
            : document.querySelector('#main_container > footer.footer');
        const clientId = documentBody.querySelector(':scope > .client-id');
        const { gameLinks } = settings;
        gameLinks.hidden = !(siteFooter || clientId);
        toolbar.append(tablist);
        sidebar.append(toolbar);
        shell.append(mapSlot, sidebar);

        // Den gemeinsamen Elternknoten beibehalten, damit die nativen delegierten Handler greifen.
        let parent = mapOuter.parentElement;
        while (panels.some(({ node }) => !parent.contains(node))) parent = parent.parentElement;
        let anchor = mapOuter;
        while (anchor.parentElement !== parent) anchor = anchor.parentElement;
        parent.insertBefore(shell, anchor);
        settings.dock.hidden = true;

        const moved = [];
        const marked = [];
        const tabs = new Map();
        function move(node, target) {
            const marker = document.createComment('lssw');
            node.before(marker);
            moved.push({ node, marker });
            target.append(node);
        }
        if (siteFooter) {
            if (nextToDivider === siteFooter) tag(footerDivider, 'lssw-footer-divider', marked);
            move(siteFooter, gameLinks);
            tag(siteFooter, 'lssw-site-footer', marked);
        }
        if (clientId) {
            move(clientId, gameLinks);
            tag(clientId, 'lssw-client-id', marked);
        }
        move(mapOuter, mapSlot);
        for (let element = mapElement.parentElement; element !== mapOuter; element = element.parentElement) {
            tag(element, 'lssw-map-fill', marked);
        }

        const viewPanel = { id: 'view', scrollId: '', icon: 'cog', node: settings.view };
        for (const { id, scrollId, icon, node } of [...panels, viewPanel]) {
            const button = document.createElement('button');
            button.id = `lssw-tab-${id}`;
            button.className = 'lssw-tab';
            button.type = 'button';
            button.setAttribute('role', 'tab');
            button.setAttribute('aria-controls', `lssw-pane-${id}`);
            const symbol = document.createElement('span');
            const name = document.createTextNode('');
            if (id === 'view') {
                // Our own tab: the blue “LSSR” mark is its visible and accessible name in every language. The
                // tooltip and description spell out the project name.
                symbol.className = 'lssw-brand-mark';
                symbol.textContent = 'LSSR';
                button.title = 'LSS-Redesign';
                button.append(symbol);
            } else {
                symbol.setAttribute('aria-hidden', 'true');
                symbol.className = `glyphicon glyphicon-${icon}`;
                button.append(symbol, name);
            }
            button.addEventListener('click', () => selectPanel(id));
            tablist.append(button);

            const pane = document.createElement('div');
            pane.id = `lssw-pane-${id}`;
            pane.className = 'lssw-pane';
            pane.setAttribute('role', 'tabpanel');
            pane.setAttribute('aria-labelledby', button.id);
            pane.tabIndex = 0;
            sidebar.append(pane);
            move(node, pane);
            if (id !== 'view') tag(node, 'lssw-outer', marked);

            const scroll = document.getElementById(scrollId);
            if (scroll && node.contains(scroll)) {
                tag(scroll, 'lssw-scroll', marked);
                for (let element = scroll.parentElement; element !== pane; element = element.parentElement) {
                    tag(element, 'lssw-flex', marked);
                }
            }
            const activity = id === 'chat' || id === 'radio' ? watchTabActivity(id, node, button) : undefined;
            tabs.set(id, { button, pane, activity, name });
        }

        tablist.addEventListener('keydown', event => {
            const ids = [...tabs.keys()];
            const index = ids.indexOf(active);
            const next = {
                ArrowLeft: ids[(index + ids.length - 1) % ids.length],
                ArrowRight: ids[(index + 1) % ids.length],
                Home: ids[0],
                End: ids.at(-1),
            }[event.key];
            if (!next) return;
            event.preventDefault();
            event.stopPropagation();
            selectPanel(next, true);
        });

        workspace = { shell, tablist, tabs, moved, marked };
        localizeTabs(workspace);
        // A control inside the settings keeps focus; only the dock's own toggle hands it to the tab.
        const settingControl = settingsFocused && focused !== settings.label;
        selectPanel(settingsFocused ? 'view' : focusedPanel?.id ?? active, settingsFocused && !settingControl);
        if (settingControl) settings.revealSection(focused);
        if (settingControl || focusedPanel || mapOuter.contains(focused)) focused.focus({ preventScroll: true });
        dimensions.observe(mapElement);
        if (navbar) dimensions.observe(navbar);
        for (const node of [mapOuter, mapElement]) {
            popout.observe(node, { attributes: true, attributeFilter: ['style', 'hidden'] });
        }
        scheduleDimensions();
    }

    function unmount() {
        if (!workspace) return;
        const focused = /** @type {HTMLElement | null} */ (document.activeElement);
        const viewPane = workspace.tabs.get('view').pane;
        const settingsFocused = viewPane.contains(focused) || workspace.tabs.get('view').button === focused;
        const restoreFocus = mapOuter.contains(focused) || panels.some(({ node }) => node.contains(focused));
        // A player working in a setting keeps the dock open with focus where it was.
        // The section tabs and the inline notes are not part of the dock.
        const keepFocus = settingsFocused && Boolean(focused.closest('.lssw-choices')) && !focused.closest('.lssw-changelog');
        dimensions.disconnect();
        popout.disconnect();
        for (const { activity } of workspace.tabs.values()) activity?.disconnect();
        for (const { node, marker } of workspace.moved) marker.replaceWith(node);
        for (const [element, name] of workspace.marked) element.classList.remove(name);
        settings.gameLinks.hidden = true;
        settings.gameLinks.open = false;
        settings.restoreChangelog();
        settings.view.open = keepFocus;
        settings.dock.hidden = false;
        workspace.shell.remove();
        workspace = undefined;
        if (restoreFocus) focused.focus({ preventScroll: true });
        if (keepFocus) focused.focus({ preventScroll: true });
        else if (settingsFocused) settings.label.focus({ preventScroll: true });
        scheduleDimensions();
    }

