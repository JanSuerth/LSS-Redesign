// Evaluate on an open game view. Return only fixed keys and structural measurements.
(() => {
    const round = Math.round;
    const viewports = doc => {
        const { documentElement: root, defaultView: win } = doc;
        return {
            width: win.innerWidth,
            height: win.innerHeight,
            horizontalOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
        };
    };
    const visible = node => Boolean(node?.checkVisibility({ visibilityProperty: true }) && node.getClientRects().length);
    const size = node => {
        if (!visible(node)) return null;
        const { width, height } = node.getBoundingClientRect();
        return [round(width), round(height)];
    };
    // Attribute evidence only. Use the browser accessibility tree for the computed name.
    const labelEvidence = node => node ? {
        label: Boolean(node.labels?.length),
        ariaLabel: Boolean(node.getAttribute('aria-label')?.trim()),
        ariaLabelledBy: Boolean(node.getAttribute('aria-labelledby')?.trim()),
        title: Boolean(node.title?.trim()),
        placeholder: Boolean(node.getAttribute('placeholder')?.trim()),
    } : null;
    const switches = doc => Boolean(doc.querySelector('#sonderrechte_switch, .sonderrechte_switch, [name="sonderrechte_switch"]'));
    const mission = doc => {
        const find = value => doc.querySelector(value);
        const header = find('.mission_header_info');
        const left = size(find('#col_left'));
        const right = size(find('#col_right'));
        const countdown = find('span[id^="mission_countdown_start_in"]');
        return {
            viewport: viewports(doc),
            title: Boolean(find('#missionH1')),
            header: size(header),
            columnWidths: { left: left?.[0] ?? null, right: right?.[0] ?? null },
            scheduledCountdown: Boolean(countdown),
            dispatchRules: Boolean(find('#mission-aao-group')),
            vehicleList: Boolean(find('#col_right #mission-form')),
            allianceReplies: Boolean(find('#new_mission_reply, #mission_replies')),
            nativeActionBar: Boolean(find('#container_navbar_alarm')),
            facts: Boolean(find('.lssw-scheduled-facts')),
            requirements: Boolean(find('.lssw-scheduled-requirements')),
            restyled: doc.body.classList.contains('lssw-mission'),
            lssmStickySpacer: Boolean(header?.nextElementSibling?.id.endsWith('ecw-sticky_header-heightdiv')),
            specialRightsSwitch: switches(doc),
        };
    };
    const find = value => document.querySelector(value);
    const count = value => document.querySelectorAll(value).length;
    const isOverview = location.pathname === '/' && Boolean(find('#map_outer #map'));
    const isMission = /^\/missions\/\d+\/?$/.test(location.pathname);
    const pages = new Map([
        ['/settings/index', 'settings'], ['/aaos', 'dispatch-rules'], ['/buildings', 'buildings'],
        ['/vehicles', 'vehicles'], ['/einsaetze', 'mission-catalog'], ['/leitstellenansicht', 'control-centre'],
    ]);
    const page = isOverview ? 'overview' : isMission ? 'mission'
        : /^\/buildings\/\d+\/?$/.test(location.pathname) ? 'building-detail'
            : pages.get(location.pathname) ?? 'other';
    const missionFrame = [...document.querySelectorAll('iframe')]
        .find(frame => frame.contentDocument?.getElementById('missionH1'));
    const report = {
        schema: 1,
        page,
        viewport: viewports(document),
        theme: document.body.matches('.dark:not(.bright)') ? 'dark' : 'light',
        systemDark: matchMedia('(prefers-color-scheme: dark)').matches,
        structure: {
            mainRegions: count('main, [role="main"]'),
            headings: count('h1, h2, h3, [role="heading"]'),
            tables: count('table'),
            forms: count('form'),
        },
        specialRightsSwitch: switches(document),
    };
    if (page === 'settings') {
        report.settings = {
            checkboxes: count('input[type="checkbox"]'),
            selects: count('select'),
        };
    }
    if (isOverview) {
        const mapFilter = find('#map_outer img[src*="layer_filter"]')?.closest('button, a, [role="button"]');
        report.overview = {
            panels: Object.fromEntries(['map', 'missions', 'buildings', 'chat', 'radio']
                .map(panel => [panel, size(find(`#${panel}_outer`))])),
            // The game's own column classes on each panel, which v2 leaves in place: the native arrangement.
            panelClasses: Object.fromEntries(['map', 'missions', 'buildings', 'chat', 'radio']
                .map(panel => [panel, [...(find(`#${panel}_outer`)?.classList ?? [])]])),
            mapFilterLabelEvidence: labelEvidence(mapFilter),
            missionSearchLabelEvidence: labelEvidence(find('#search_input_field_missions')),
            missionSortLabelEvidence: labelEvidence(find('#missions-sortable-select')),
            missionFilters: count('#missions-panel-head .mission_selection'),
            missionFiltersWithPressedState: count('#missions-panel-head .mission_selection[aria-pressed]'),
            nativeMobileNavigation: visible(find('#navbar-mobile-footer')),
            restyled: document.body.classList.contains('lssw-tone'),
            sidebarTabs: count('.lssw-tabs [role="tab"]'),
            selectedSidebarTabs: count('.lssw-tabs [aria-selected="true"]'),
        };
    }
    if (isMission) report.mission = mission(document);
    if (missionFrame) {
        const bounds = missionFrame.getBoundingClientRect();
        const frameVisible = visible(missionFrame);
        const { clientWidth, clientHeight } = document.documentElement;
        const horizontal = frameVisible && (bounds.left < 0 || bounds.right > clientWidth);
        const vertical = frameVisible && (bounds.top < 0 || bounds.bottom > clientHeight);
        report.framedMission = {
            ...mission(missionFrame.contentDocument),
            frameOutsideViewport: horizontal || vertical,
            frameClipping: { horizontal, vertical },
        };
    }
    // The game's header: its menus' structure only (tags, ids, classes, geometry), no texts.
    const navbar = find('.navbar-fixed-top') ?? find('#col_navbar_holder');
    if (navbar) {
        const brief = element => ({ tag: element.tagName.toLowerCase(), id: element.id.replace(/\d{3,}/g, ':id') || undefined,
            classes: [...element.classList], box: (({ left, top, width, height }) => [left, top, width, height].map(Math.round))(element.getBoundingClientRect()) });
        report.header = {
            root: brief(navbar),
            lists: [...navbar.querySelectorAll('ul.nav')].map(list => ({ ...brief(list), parent: brief(list.parentElement),
                items: [...list.children].map(item => ({ ...brief(item), link: item.firstElementChild && brief(item.firstElementChild) })) })),
        };
    }
    // The game's window: tags, ids, classes and geometry only, with ids in paths replaced, so no player data.
    const lightbox = find('#lightbox_box');
    if (lightbox) {
        const shape = element => ({
            tag: element.tagName.toLowerCase(),
            id: element.id.replace(/\d{3,}/g, ':id') || undefined,
            classes: [...element.classList].map(name => name.replace(/\d{3,}/g, ':id')),
            inline: element.getAttribute('style') || undefined,
            position: getComputedStyle(element).position,
            zIndex: getComputedStyle(element).zIndex,
            box: (({ left, top, width, height }) => [left, top, width, height].map(Math.round))(element.getBoundingClientRect()),
        });
        const frame = lightbox.querySelector('iframe');
        const chain = [];
        for (let node = frame; node && node !== document.body; node = node.parentElement) chain.push(shape(node));
        // The elements in the top 120px of the window's page, where its own header is.
        const inner = frame?.contentDocument;
        const top = inner ? [...inner.querySelectorAll('body *')].filter(node => {
            const { top: y, height } = node.getBoundingClientRect();
            return height > 0 && y < 120 && node.closest('a, button, input, select, svg, script, style') === null
                && !node.matches('span, i, b, strong, small, img, br');
        }).slice(0, 40).map(shape) : [];
        // How long the window's page took, in ms from its navigation start, to find where a slow open spends time.
        const timing = inner?.defaultView?.performance.getEntriesByType('navigation')[0];
        const longTasks = inner?.defaultView?.performance.getEntriesByType('longtask') ?? [];
        report.lightbox = {
            timing: timing && Object.fromEntries(['requestStart', 'responseStart', 'responseEnd', 'domInteractive',
                'domContentLoadedEventStart', 'domContentLoadedEventEnd', 'loadEventStart', 'loadEventEnd', 'transferSize']
                .map(key => [key, Math.round(timing[key])])),
            resources: inner?.defaultView?.performance.getEntriesByType('resource')
                .map(entry => ({ type: entry.initiatorType, path: new URL(entry.name).pathname.replace(/\d+/g, ':id'),
                    start: Math.round(entry.startTime), duration: Math.round(entry.duration) }))
                .sort((a, b) => b.duration - a.duration).slice(0, 8),
            longTasks: longTasks.length,
            frameAge: inner && Math.round(inner.defaultView.performance.now()),
            frameReady: inner?.readyState,
            frameUrl: inner?.location.pathname.replace(/\d+/g, ':id'),
            content: (container => container && [container.getBoundingClientRect().height, container.scrollHeight,
                getComputedStyle(container).visibility, getComputedStyle(container).display])(inner?.getElementById('iframe-inside-container')),
            frameTop: top,
            frameSrc: frame?.getAttribute('src')?.replace(/\d+/g, ':id'),
            chain,
            children: [...lightbox.children].map(shape),
            bodySiblings: [...document.body.children].filter(node => /lightbox/i.test(node.id + node.className)).map(shape),
        };
    }
    return report;
})()
