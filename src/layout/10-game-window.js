    // Building and vehicle windows stay native. With game button styling on, their buttons and status labels use
    // the shared palette, small buttons reach the 24 px target size, and every control shows the shared focus ring.
    function styleGameWindow() {
        const container = document.getElementById('iframe-inside-container');
        if (!container) return;
        const scope = 'body.lssw-window.lssw-game-buttons #iframe-inside-container';
        // The vehicle window's previous and next arrows, and its action buttons below the details card.
        const vehicleArrows = '.btn-group:has(> .btn > .glyphicon-arrow-left)';
        const vehicleActions = '#vehicle_details ~ .btn-group';
        addStyle(`
            ${buttonStyles}
            ${uiStyles}
            ${Object.entries({ ...buttonColors, default: labelDefault }).map(([variant, colors]) => `
                ${scope} .label-${variant}:not(.building_list_vehicle_element .label, .btn .label) {
                    background-color: ${Array.isArray(colors) ? colors[0] : colors};
                    color: #fff;
                }
            `).join('')}
            /* The game's own badges with white text below 4.5:1; the fire and THW badges already pass. */
            ${Object.entries({
                blue: buttonColors.primary[0], grey: labelDefault,
                polizei: buttonColors.success[0], rettungsdienst: buttonColors.danger[0],
            }).map(([variant, color]) => `
                ${scope} .badge-${variant} {
                    background-color: ${color};
                    color: #fff;
                }
            `).join('')}
            /* Bootstrap's extra small buttons, alone or in a group like the vehicle's distance filter, are 22 px tall;
               two more pixels reach the WCAG 2.5.8 target size. */
            ${scope} :is(.btn-xs, .btn-group-xs > .btn) {
                padding-block: 2px;
            }
            /* The dispatch rules page (/aaos, issue #110): each column lists its rules with line breaks between the
               button groups. The column becomes a list with a 4 px gap, and each rule and its menu toggle are 24 px
               tall. The player's colours, the order and the menus stay as the game sets them. */
            ${scope} #mission-aao-group .tab-pane > .row > [class*="col-"]:has(> .aao_btn_group) {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                gap: 4px;
                margin-block-end: 8px;
            }
            ${scope} #mission-aao-group .tab-pane > .row > [class*="col-"] > br { display: none; }
            ${scope} #mission-aao-group .aao_btn_group { display: inline-flex; max-width: 100%; }
            ${scope} #mission-aao-group .aao_btn_group > .btn {
                display: inline-flex;
                align-items: center;
                min-block-size: 24px;
            }
            ${scope} #mission-aao-group .aao_btn_group > .btn:first-child {
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            ${scope} #mission-aao-group .aao_btn_group > .dropdown-toggle { min-inline-size: 24px; justify-content: center; }
            /* A rule without its own colour comes with an empty background and black text in the inline style, which
               is unreadable on the dark button surface. It takes the theme's text colour instead. */
            ${scope} #mission-aao-group .aao_btn_group > .btn[style*="background-color:#;"] {
                color: var(--lssw-text) !important;
            }
            /* The settings page (/settings/index, issue #112): each checkbox row is a 24 px target with an 18 px box,
               rows sit 8 px apart instead of behind blank lines, section headings are smaller, and the save button
               floats at the bottom right instead of in a full-width coloured bar. Fields, values and the form stay
               as the game sends them. */
            ${scope} #form_settings .settings-tab-body > br { display: none; }
            ${scope} #form_settings .check-box-label {
                display: flex;
                align-items: center;
                gap: 8px;
                inline-size: fit-content;
                max-inline-size: 100%;
                min-block-size: 24px;
                margin-block: 8px;
                font-weight: 400;
            }
            ${scope} #form_settings .check-box-label > input[type="checkbox"] {
                flex: none;
                inline-size: 18px;
                block-size: 18px;
                margin: 0;
                accent-color: var(--lssw-link);
            }
            ${scope} #form_settings .select-container { margin-block-end: 12px; }
            ${scope} #form_settings .settings-tab-body h2 { font-size: 22px; margin-block: 16px 8px; }
            ${scope} #form_settings .settings-tab-body h3 { font-size: 18px; }
            ${scope} #form_settings .settings-tab-body { padding-block-end: 72px; }
            ${scope} #form_settings .navbar-fixed-bottom {
                inset-inline: auto 0;
                min-block-size: 0;
                border: 0;
                background: none;
                box-shadow: none;
                pointer-events: none;
            }
            ${scope} #form_settings .navbar-fixed-bottom .form-actions > [type="submit"] {
                margin: 0 16px 16px 0;
                box-shadow: 0 2px 8px rgb(0 0 0 / 30%);
                pointer-events: auto;
            }
            /* Alliance pages (issue #111): the sub-navigation's links sit in one compact, wrapping row of 32 px targets
               instead of 50 px rows with wide gaps, and links in tables, such as member names and forum threads,
               reach 24 px. The links, their order and the game's colours stay. */
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) .navbar-nav {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
                float: none;
                margin: 0;
                padding-block: 0 8px;
            }
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) .navbar-nav > li { float: none; }
            /* The bar keeps the game's white text on red in both themes; the window's link colour would fall below 4.5:1. */
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) :is(.navbar-brand, .navbar-nav > li > a) { color: #fff; }
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) .navbar-nav > li > a {
                display: flex;
                align-items: center;
                min-block-size: 32px;
                padding: 4px 10px;
                border-radius: 6px;
                line-height: 1.3;
            }
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) .navbar-nav > li > a:hover {
                background-color: rgb(0 0 0 / 18%);
            }
            ${scope} .table td :is(a, h5 > a):not(.btn) {
                display: inline-block;
                min-block-size: 24px;
                padding-block: 2px;
            }
            /* Buttons keep the shared ring inside, which no clipping container can hide; other controls get it outside. */
            ${scope} :is(a, button, input, select, textarea, summary, [tabindex]):not(.btn):focus-visible {
                outline: 2px solid var(--lssw-focus);
                outline-offset: 2px;
            }
            /* Bootstrap also rings its buttons and tabs after a mouse click; keyboard focus keeps the ring above. */
            ${scope} :is(.btn, .nav > li > a):focus:not(:focus-visible) {
                outline: none;
            }
            /* The building's facts list: every value and its actions share one 24 px line, rows and controls get room. */
            ${scope} dl.dl-horizontal > :is(dt, dd) {
                line-height: 24px;
            }
            ${scope} dl.dl-horizontal > dd {
                margin-block-end: 4px;
            }
            ${scope} dl.dl-horizontal > dd > :is(.btn, .btn-group) {
                margin-inline-start: 4px;
                vertical-align: middle;
            }
            /* Joined button groups in the facts list and the building navigation become separate buttons. */
            ${scope} :is(dl.dl-horizontal > dd > .btn-group, #building-navigation-container, ${vehicleArrows}) {
                display: inline-flex;
                flex-wrap: wrap;
                gap: 4px;
            }
            ${scope} :is(dl.dl-horizontal > dd > .btn-group, #building-navigation-container, ${vehicleArrows}, ${vehicleActions}) > .btn {
                float: none;
                margin: 0;
                border-radius: 7px;
            }
            ${scope} ${vehicleArrows} > .btn { min-inline-size: 28px; }
            /* The vehicle's actions: one wrapping row; deleting keeps its distance at the end. */
            ${scope} ${vehicleActions} {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
                float: none;
                inline-size: 100%;
            }
            ${scope} ${vehicleActions} > .btn-danger { margin-inline-start: auto; }
            /* The vehicle's details card is narrow: each name sits above its value, so neither wraps mid-name. */
            ${scope} #vehicle_details .row {
                display: grid;
                gap: 1px;
                margin: 0 0 8px;
            }
            ${scope} #vehicle_details .row::before, ${scope} #vehicle_details .row::after { content: none; }
            ${scope} #vehicle_details .row > [class*="col-"] {
                float: none;
                inline-size: auto;
                padding: 0;
            }
            ${scope} #vehicle_details .row > :first-child {
                color: var(--lssw-muted);
                font-size: 12px;
                font-weight: 600;
            }
            ${scope} #vehicle_details .row > :first-child :is(b, strong) { font-weight: inherit; }
            /* The distance filter stays one segmented choice, with larger segments and rounded ends. */
            ${scope} #group_max_distance {
                display: flex;
                flex-wrap: wrap;
            }
            ${scope} #group_max_distance > h4 { flex-basis: 100%; }
            ${scope} #group_max_distance > .btn-distance-filter {
                float: none;
                min-block-size: 28px;
                padding: 4px 9px;
                font-size: 12px;
            }
            ${scope} #group_max_distance > .btn-distance-filter:nth-child(1 of .btn-distance-filter) {
                border-start-start-radius: 7px;
                border-end-start-radius: 7px;
            }
            ${scope} #group_max_distance > .btn-distance-filter:nth-last-child(1 of .btn-distance-filter) {
                border-start-end-radius: 7px;
                border-end-end-radius: 7px;
            }
            /* A breadcrumb with only the building's own name repeats the title below it. */
            ${scope} > ol.breadcrumb:not(:has(> li + li)) { display: none; }
            /* Tabs: the overview's quiet segmented style instead of the game's coloured active tab. */
            ${scope} :is(.nav-tabs, .nav-pills) {
                display: flex;
                flex-wrap: wrap;
                gap: 2px;
                inline-size: fit-content;
                max-inline-size: 100%;
                margin-block-end: 8px;
                padding: 3px;
                border: 1px solid var(--lssw-line);
                border-radius: 9px;
                background: var(--lssw-soft);
            }
            ${scope} :is(.nav-tabs, .nav-pills)::before, ${scope} :is(.nav-tabs, .nav-pills)::after { content: none; }
            ${scope} :is(.nav-tabs, .nav-pills) > li { float: none; margin: 0; }
            ${scope} :is(.nav-tabs, .nav-pills) > li > a {
                margin: 0;
                padding: 6px 12px;
                border: 1px solid transparent;
                border-radius: 7px;
                background: transparent;
                color: var(--lssw-muted);
                font-weight: 600;
                line-height: 1.3;
            }
            ${scope} :is(.nav-tabs, .nav-pills) > li:not(.active) > a:hover {
                border-color: transparent;
                background: var(--lssw-raised);
                color: var(--lssw-text);
            }
            ${scope} :is(.nav-tabs, .nav-pills) > li.active > a,
            ${scope} :is(.nav-tabs, .nav-pills) > li.active > a:is(:hover, :focus) {
                border-color: var(--lssw-line);
                background: var(--lssw-selected);
                color: var(--lssw-text);
                box-shadow: var(--lssw-shadow);
            }
            /* The building's vehicles: compact rows. Players choose their own vehicle graphics, so large or wide ones
               scale into the space of the game's standard 77 × 38 picture, keeping their proportions; smaller ones
               stay as they are. */
            ${scope} #vehicle_table > tbody > tr > td {
                padding-block: 4px;
                vertical-align: middle;
            }
            ${scope} #vehicle_table > tbody > tr > td > img.vehicle_image_reload {
                block-size: auto;
                max-block-size: 40px;
                inline-size: auto;
                max-inline-size: 120px;
                vertical-align: middle;
            }
            /* Plain selects and text fields, such as the school's room and sharing choices, are 20 px tall. */
            ${scope} :is(select:not([multiple]), input:is(:not([type]), [type="text"], [type="search"], [type="number"])) {
                min-block-size: 24px;
            }
            /* Forced colours drop the game's fills, the only visible sign of the selected tab and distance. */
            @media (forced-colors: active) {
                body.lssw-window #iframe-inside-container :is([role="tab"][aria-selected="true"], .btn[aria-current="true"]) {
                    border-color: Highlight;
                    background: Highlight;
                    color: HighlightText;
                    text-decoration: underline;
                }
            }
            /* The vehicle's status switch sits between two detail rows and is longer in some languages. */
            ${scope} #vehicle_details #change_fms {
                max-inline-size: 100%;
                margin-block: 3px 6px;
                white-space: normal;
                text-align: start;
            }
            /* Tasks: the game writes each count in white across its light green bar and grey track, below 3:1 on the
               bar. The count moves beside a slim bar in the card's own text colour; the bar keeps its share. */
            ${scope} .task_panel .progress {
                display: grid;
                grid-template-columns: minmax(0, 1fr) auto;
                align-items: center;
                column-gap: 8px;
                block-size: auto;
                overflow: visible;
                border-radius: 0;
                background: none !important;
                box-shadow: none;
            }
            ${scope} .task_panel .progress::before,
            ${scope} .task_panel .progress > .progress-bar {
                grid-area: 1 / 1;
                block-size: 8px;
                border-radius: 4px;
            }
            ${scope} .task_panel .progress::before {
                content: '';
                background: var(--lssw-line);
            }
            ${scope} .task_panel .progress > .progress-bar {
                background: var(--lssw-green);
                box-shadow: none;
            }
            ${scope} .task_panel .progress > :not(.progress-bar) {
                position: static !important;
                grid-area: 1 / 2;
                inline-size: auto !important;
                min-inline-size: 9ch;
                color: inherit !important;
                text-align: end !important;
                font-variant-numeric: tabular-nums;
            }
            ${scope} .task_panel {
                margin-block-end: 8px;
            }
            ${scope} .finished-tasks-tab {
                background-color: ${buttonColors.success[0]};
                color: #fff;
            }
            /* The game's dark task heading fades down from bright green, under 3:1 for its grey text at the top. */
            body.lssw-window.lssw-game-buttons${nativeDark} #iframe-inside-container .task-tab-content .panel-success > .panel-heading {
                background: var(--lssw-success-surface);
                color: var(--lssw-text);
            }
            @media (forced-colors: active) {
                ${scope} .task_panel .progress::before {
                    outline: 1px solid CanvasText;
                }
                ${scope} .task_panel .progress > .progress-bar {
                    forced-color-adjust: none;
                    background: Highlight;
                }
            }
        `);
        // The game marks the selected tab and distance only by colour, and its icon buttons have no usable name.
        const { code } = missionResourceLabels();
        const arrowNames = {
            de: { vehicles: ['Vorheriges Fahrzeug', 'Nächstes Fahrzeug'], buildings: ['Vorheriges Gebäude', 'Nächstes Gebäude'] },
            en: { vehicles: ['Previous vehicle', 'Next vehicle'], buildings: ['Previous building', 'Next building'] },
            nl: { vehicles: ['Vorig voertuig', 'Volgend voertuig'], buildings: ['Vorig gebouw', 'Volgend gebouw'] },
        };
        const [previousName, nextName] = (arrowNames[code] ?? arrowNames.en)[location.pathname.split('/')[1]] ?? [];
        // Every attribute the layout wrote is tracked until it is removed again. A write by the game, even of the
        // same value, makes the attribute the game's; the layout only fills it again once the game removes it.
        const managed = ['aria-selected', 'aria-current', 'aria-label', 'aria-labelledby', 'id',
            'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext', 'aria-hidden', 'alt'];
        const owned = new Map();
        let enabled = false;
        let observer;
        let frame;
        let focusedFilter;
        const release = records => {
            for (const { type, target, attributeName } of records) {
                if (type === 'attributes' && managed.includes(attributeName)) owned.get(target)?.delete(attributeName);
            }
        };
        const wanted = () => {
            const values = new Map();
            const want = (element, name, value) => {
                if (!values.has(element)) values.set(element, new Map());
                values.get(element).set(name, value);
            };
            for (const tab of container.querySelectorAll('[role="tablist"] > li > [role="tab"]')) {
                want(tab, 'aria-selected', String(tab.parentElement.classList.contains('active')));
            }
            for (const filter of container.querySelectorAll('.btn-distance-filter.btn-success')) want(filter, 'aria-current', 'true');
            // Icon-only buttons: the icon font's private-use character is no name; the game's tooltip or ours is.
            for (const button of container.querySelectorAll(':is(a, button).btn:has(> .glyphicon:only-child)')) {
                if (button.textContent.trim()) continue;
                const icon = /** @type {HTMLElement | null} */ (button.firstElementChild);
                const name = icon.title.trim() || (icon.classList.contains('glyphicon-arrow-left') ? previousName
                    : icon.classList.contains('glyphicon-arrow-right') ? nextName : '');
                if (name) want(button, 'aria-label', name);
            }
            // The school's course select has only a heading above it, and its sharing label points at the wrong select:
            // "Earnings per day and trainees" stands before the price but names the duration under "Share with the alliance".
            const heading = node => (node?.matches('h1, h2, h3, h4, h5, h6') ? node : undefined);
            const select = id => /** @type {HTMLSelectElement | null} */ (container.querySelector(`select#${id}:not([aria-label])`));
            const course = select('education_select');
            const price = select('alliance_cost');
            const duration = select('alliance_duration');
            const misplaced = price?.previousElementSibling?.matches('label[for="alliance_duration"]')
                ? price.previousElementSibling : undefined;
            const names = [
                [course, !course?.labels.length && heading(course?.previousElementSibling)],
                [price, !price?.labels.length && misplaced],
                [duration, misplaced && [...duration?.labels ?? []].every(label => label === misplaced)
                    && duration?.previousElementSibling?.matches('.alert')
                    && heading(duration.previousElementSibling.previousElementSibling)],
            ];
            for (const [control, label] of names) {
                if (!control || !label) continue;
                const labelId = owned.get(label)?.get('id') ?? (label.id || `lssw-label-${control.id}`);
                if (!label.id || owned.get(label)?.has('id')) want(label, 'id', labelId);
                want(control, 'aria-labelledby', labelId);
            }
            // Task bars have neither name nor value: the task names the bar, and the count beside it is its value.
            // A range the game sets itself is kept whole, and the count stays readable unless the bar carries it.
            const range = ['aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'];
            for (const bar of container.querySelectorAll('.task_panel .progress > .progress-bar[role="progressbar"]')) {
                const count = [...bar.parentElement.children].find(node => !node.matches('.progress-bar'));
                const text = count?.textContent.trim().replace(/\s+/g, ' ') ?? '';
                const title = bar.closest('.task_panel').querySelector('.panel-heading > div > div:first-child')
                    ?.textContent.trim().replace(/\s+/g, ' ');
                if (title) want(bar, 'aria-label', title);
                if (range.some(name => bar.hasAttribute(name) && !owned.get(bar)?.has(name))) continue;
                const [now, max] = /^(\d[\d.,\s]*)\/\s*(\d[\d.,\s]*)$/.exec(text)?.slice(1)
                    .map(part => Number(part.replace(/\D/g, ''))) ?? [];
                if (!(max > 0)) continue;
                want(bar, 'aria-valuemin', '0');
                want(bar, 'aria-valuemax', String(max));
                want(bar, 'aria-valuenow', String(Math.min(now, max)));
                want(bar, 'aria-valuetext', text);
                want(count, 'aria-hidden', 'true');
            }
            // The credit icon beside each reward repeats the word after it.
            for (const icon of container.querySelectorAll('.task_panel img.navbar-icon')) want(icon, 'alt', '');
            return values;
        };
        const describe = () => {
            if (observer) release(observer.takeRecords());
            const values = enabled ? wanted() : new Map();
            for (const [element, mine] of owned) {
                for (const name of mine.keys()) {
                    if (values.get(element)?.has(name)) continue;
                    element.removeAttribute(name);
                    mine.delete(name);
                }
                if (!mine.size) owned.delete(element);
            }
            for (const [element, entries] of values) {
                for (const [name, value] of entries) {
                    const mine = owned.get(element) ?? new Map();
                    if (!mine.has(name) && element.hasAttribute(name)) continue;
                    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
                    owned.set(element, mine.set(name, value));
                }
            }
            // The layout's own writes are not the game's.
            observer?.takeRecords();
            // The game rebuilds the distance filter on every choice, which drops keyboard focus to the page.
            if (focusedFilter && !focusedFilter.element.isConnected && document.activeElement === documentBody) {
                const pane = container.querySelector(`[id="${CSS.escape(focusedFilter.pane)}"]`);
                /** @type {HTMLElement | null | undefined} */ (pane?.querySelector(`.btn-distance-filter[distance="${CSS.escape(focusedFilter.distance)}"]`))
                    ?.focus({ preventScroll: true });
            }
        };
        const relevant = ({ type, target, attributeName }) => {
            // Task countdowns tick every second and hold nothing the layout names.
            const element = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
            if (element?.closest('[id^="task_countdown_"]')) return false;
            if (type === 'childList') return true;
            if (type === 'characterData') return Boolean(target.parentElement?.closest('.btn, .task_panel :is(.progress, .panel-heading)'));
            // The game's own write to one of these attributes can make another one of ours obsolete.
            if (managed.includes(attributeName) || attributeName === 'for') return true;
            if (attributeName === 'title') return target.matches('.glyphicon');
            return target.matches('li, a, button, input, .glyphicon');
        };
        const schedule = records => {
            release(records);
            if (!records.some(relevant)) return;
            frame ??= requestAnimationFrame(() => {
                frame = undefined;
                describe();
            });
        };
        container.addEventListener('focusin', event => {
            const filter = /** @type {Element} */ (event.target).closest('.btn-distance-filter');
            focusedFilter = filter && {
                element: filter,
                pane: filter.closest('.tab-pane')?.id ?? '',
                distance: filter.getAttribute('distance') ?? '',
            };
        });
        const observe = () => {
            if (enabled && !observer) {
                observer = new MutationObserver(schedule);
                observer.observe(container, {
                    subtree: true, childList: true, characterData: true,
                    attributes: true, attributeFilter: ['class', 'title', 'for', ...managed],
                });
            } else if (!enabled && observer) {
                observer.disconnect();
                observer = undefined;
                if (frame !== undefined) cancelAnimationFrame(frame);
                frame = undefined;
            }
        };
        const sync = () => {
            enabled = getSetting(modeKey, 'layout') !== 'off';
            documentBody.classList.toggle('lssw-window', enabled);
            documentBody.classList.toggle('lssw-game-buttons', enabled && featureEnabled(gameButtonsKey));
            describe();
            observe();
        };
        addValueChangeListener(settingKey(modeKey), sync);
        if (featureSettings) addValueChangeListener(settingKey(gameButtonsKey), sync);
        sync();
    }

