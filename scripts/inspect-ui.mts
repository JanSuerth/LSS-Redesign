// Evaluate on an open game view. Return only fixed keys and structural measurements.
(() => {
    const round = Math.round;
    const viewports = (doc: Document) => {
        const { documentElement: root, defaultView: win } = doc;
        if (!win) throw new Error('Expected a document in a browser window.');
        return {
            width: win.innerWidth,
            height: win.innerHeight,
            horizontalOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
        };
    };
    const visible = (node: Element | null): node is Element => Boolean(node?.checkVisibility({ visibilityProperty: true }) && node.getClientRects().length);
    const size = (node: Element | null) => {
        if (!visible(node)) return null;
        const { width, height } = node.getBoundingClientRect();
        return [round(width), round(height)];
    };
    // Attribute evidence only. Use the browser accessibility tree for the computed name.
    const labelEvidence = (node?: Element | null) => node ? {
        label: Boolean('labels' in node && (node as HTMLInputElement).labels?.length),
        ariaLabel: Boolean(node.getAttribute('aria-label')?.trim()),
        ariaLabelledBy: Boolean(node.getAttribute('aria-labelledby')?.trim()),
        title: Boolean(node.getAttribute('title')?.trim()),
        placeholder: Boolean(node.getAttribute('placeholder')?.trim()),
    } : null;
    const switches = (doc: Document) => Boolean(doc.querySelector('#sonderrechte_switch, .sonderrechte_switch, [name="sonderrechte_switch"]'));
    const mission = (doc: Document) => {
        const find = (value: string) => doc.querySelector(value);
        const header = find('.mission_header_info');
        const left = size(find('#col_left'));
        const right = size(find('#col_right'));
        const box = [...doc.querySelectorAll('#mission-form input.vehicle_checkbox')].find(visible);
        const rect = box?.getBoundingClientRect();
        const countdown = find('span[id^="mission_countdown_start_in"]');
        return {
            viewport: viewports(doc),
            title: Boolean(find('#missionH1')),
            header: size(header),
            columnWidths: { left: left?.[0] ?? null, right: right?.[0] ?? null },
            scheduledCountdown: Boolean(countdown),
            dispatchRules: Boolean(find('#mission-aao-group')),
            vehicleList: Boolean(find('#col_right #mission-form, #mw-area #mission-form')),
            firstVehicleInView: box && rect ? doc.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === box : null,
            allianceReplies: Boolean(find('#new_mission_reply, #mission_replies')),
            nativeActionBar: Boolean(find('#container_navbar_alarm')),
            facts: Boolean(find('.lssw-scheduled-facts')),
            requirements: Boolean(find('.lssw-scheduled-requirements')),
            restyled: doc.body.classList.contains('lssw-mission') || Boolean(find('.mw-host #mw-area')),
            lssmStickySpacer: Boolean(header?.nextElementSibling?.id.endsWith('ecw-sticky_header-heightdiv')),
            specialRightsSwitch: switches(doc),
        };
    };
    const find = (value: string) => document.querySelector<HTMLElement>(value);
    const count = (value: string) => document.querySelectorAll(value).length;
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
    const report: Record<string, unknown> = {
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
    if (missionFrame?.contentDocument) {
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
        const brief = (element: Element) => ({ tag: element.tagName.toLowerCase(), id: element.id.replace(/\d{3,}/g, ':id') || undefined,
            classes: [...element.classList], box: (({ left, top, width, height }) => [left, top, width, height].map(Math.round))(element.getBoundingClientRect()) });
        report.header = {
            root: brief(navbar),
            lists: [...navbar.querySelectorAll('ul.nav')].map(list => ({ ...brief(list), parent: list.parentElement && brief(list.parentElement),
                items: [...list.children].map(item => ({ ...brief(item), link: item.firstElementChild && brief(item.firstElementChild) })) })),
        };
    }
    // The game's window: tags, ids, classes and geometry only, with ids in paths replaced, so no player data.
    const lightbox = find('#lightbox_box');
    if (lightbox) {
        const shape = (element: Element) => ({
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
        for (let node: HTMLElement | null = frame; node && node !== document.body; node = node.parentElement) chain.push(shape(node));
        // The elements in the top 120px of the window's page, where its own header is.
        const inner = frame?.contentDocument;
        const top = inner ? [...inner.querySelectorAll('body *')].filter(node => {
            const { top: y, height } = node.getBoundingClientRect();
            return height > 0 && y < 120 && node.closest('a, button, input, select, svg, script, style') === null
                && !node.matches('span, i, b, strong, small, img, br');
        }).slice(0, 40).map(shape) : [];
        // How long the window's page took, in ms from its navigation start, to find where a slow open spends time.
        const timing = inner?.defaultView?.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        const longTasks = inner?.defaultView?.performance.getEntriesByType('longtask') ?? [];
        report.lightbox = {
            timing: timing && Object.fromEntries((['requestStart', 'responseStart', 'responseEnd', 'domInteractive',
                'domContentLoadedEventStart', 'domContentLoadedEventEnd', 'loadEventStart', 'loadEventEnd', 'transferSize'] as const)
                .map(key => [key, Math.round(timing[key])])),
            resources: inner?.defaultView?.performance.getEntriesByType('resource')
                .map(entry => ({ type: (entry as PerformanceResourceTiming).initiatorType, path: new URL(entry.name).pathname.replace(/\d+/g, ':id'),
                    start: Math.round(entry.startTime), duration: Math.round(entry.duration) }))
                .sort((a, b) => b.duration - a.duration).slice(0, 8),
            longTasks: longTasks.length,
            frameAge: inner?.defaultView && Math.round(inner.defaultView.performance.now()),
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
    // The overview's look: computed colours of the game's shared building blocks and the panels' outer structure,
    // with ids replaced and no texts, to build the skins (#157) on.
    if (find('#missions') && find('#buildings')) {
        const look = (selector: string) => {
            const node = [...document.querySelectorAll(selector)].find(visible);
            if (!node) return null;
            const style = getComputedStyle(node);
            return { count: document.querySelectorAll(selector).length, bg: style.backgroundColor, color: style.color,
                border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`, radius: style.borderRadius,
                font: `${style.fontSize} ${style.fontWeight} ${style.fontFamily.slice(0, 40)}`, shadow: style.boxShadow.slice(0, 60) };
        };
        const outline = (node: Element | null, depth: number): object | null => node && depth >= 0 ? { tag: node.tagName.toLowerCase(),
            id: node.id.replace(/\d{3,}/g, ':id') || undefined, classes: [...node.classList].map(name => name.replace(/\d{3,}/g, ':id')).slice(0, 6),
            bg: getComputedStyle(node).backgroundColor,
            children: depth ? [...node.children].filter(child => !child.matches('script, style')).slice(0, 8).map(child => outline(child, depth - 1)) : undefined } : null;
        // Markup shape of one entry per list (tags, classes, ids masked), never texts or attributes with data.
        const shape = (node: Element | null, depth: number): object | null => node && depth >= 0 ? { t: node.tagName.toLowerCase(),
            id: node.id.replace(/\d+/g, ':n') || undefined, c: [...node.classList].map(name => name.replace(/\d{3,}/g, ':n')).join('.') || undefined,
            d: getComputedStyle(node).display, k: depth ? [...node.children].slice(0, 10).map(child => shape(child, depth - 1)) : undefined } : null;
        const first = (selector: string) => [...document.querySelectorAll(selector)].find(visible) ?? document.querySelector(selector);
        report.overviewShapes = {
            buildingHead: shape(find('#building_panel_heading'), 3),
            buildingBodyTop: shape(find('#building_panel_body'), 2),
            building: shape(first('#building_list > li'), 5),
            chatHead: shape(find('#chat_panel_heading'), 3),
            chatBody: shape(find('#chat_panel_body'), 2),
            chatMessage: shape(first('#mission_chat_messages > li'), 3),
            radioHead: shape(find('#radio_panel_heading'), 3),
            radioBody: shape(find('#radio_panel_body'), 2),
            radioMessage: shape(first('#radio_messages > li, #radio_messages_important > li'), 4),
            missionTypes: [...document.querySelectorAll('#missions-panel-main > .mission_selection')].slice(0, 3).map(node => ({
                ariaLabel: Boolean(node.getAttribute('aria-label')), title: Boolean(node.getAttribute('title')), shape: shape(node, 1) })),
            buildingStyle: find('#building_panel_body > style')?.textContent.replace(/\d{3,}/g, ':n').slice(0, 2500),
            buildingComputed: (node => node && { list: getComputedStyle(node).display, item: getComputedStyle(node.firstElementChild ?? node).display,
                itemWidth: getComputedStyle(node.firstElementChild ?? node).width, skin: document.body.dataset.lssrSkin,
                rules: [...document.styleSheets].flatMap(sheet => { try { return [...sheet.cssRules]; } catch { return []; } })
                    .filter(rule => /building_list_vehicle/.test(rule.cssText)).map(rule => rule.cssText.slice(0, 200)).slice(0, 12) })(first('.building_list_vehicles')),
            buildingHeadStyle: (node => node && { inline: node.getAttribute('style'), height: getComputedStyle(node).height,
                maxHeight: getComputedStyle(node).maxHeight, overflow: getComputedStyle(node).overflow, box: [node.offsetHeight, node.scrollHeight],
                rules: [...document.styleSheets].flatMap(sheet => { try { return [...sheet.cssRules]; } catch { return []; } })
                    .flatMap(rule => rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule ? [...rule.cssRules] : [rule])
                    .filter((rule): rule is CSSStyleRule => { try { return rule instanceof CSSStyleRule && !!rule.selectorText && node.matches(rule.selectorText) && /height|flex|display/.test(rule.style?.cssText ?? ''); } catch { return false; } })
                    .map(rule => `${rule.selectorText.slice(0, 120)} { ${rule.style.cssText.slice(0, 160)} }`).slice(0, 15) })(find('#building_panel_heading')),
            chatKinds: (() => { const kinds: Record<string, number> = {}; for (const li of document.querySelectorAll('#mission_chat_messages > li')) {
                const key = `${[...li.classList].join('.') || '-'} bg=${getComputedStyle(li).backgroundColor} style=${Boolean(li.getAttribute('style'))} spans=${[...li.children].map(child => child.className.replace(/\d+/g, ':n')).join('|')}`;
                kinds[key] = (kinds[key] ?? 0) + 1; } return kinds; })(),
            chatCode: Object.keys(window).filter(key => /chat/i.test(key) && typeof Reflect.get(window, key) === 'function').slice(0, 20)
                .map(key => `${key}: ${String(Reflect.get(window, key)).replace(/\s+/g, ' ').slice(0, 1500)}`),
            missionEntry: shape(first('#missions-panel-body .missionSideBarEntry'), 6),
        };
        report.overviewLook = {
            body: { classes: [...document.body.classList], bg: getComputedStyle(document.body).backgroundColor, color: getComputedStyle(document.body).color },
            blocks: Object.fromEntries(['.panel', '.panel-default', '.panel-heading', '.panel-body', '.btn-default', '.btn-success',
                '.btn-danger', '.btn-primary', '.btn-warning', '.btn-info', '.btn-xs', '.label', '.label-success', '.label-danger',
                '.list-group-item', '.nav-tabs > li > a', '.nav-tabs > li.active > a', '.table', '.table td', '.form-control',
                'input[type="text"]', '.progress', '.progress-bar', '.badge', '.alert', '.dropdown-menu', '.missionSideBarEntry',
                '.panel-heading .btn-group', '#mission_select_emergency', '.building_list_li', '#mission_chat_messages li',
                '#radio_messages li', '.building_list_fms', 'a'].map(selector => [selector, look(selector)])),
            panels: ['#missions_outer', '#buildings_outer', '#chat_outer', '#radio_outer', '#map_outer'].map(selector => outline(find(selector), 3)),
        };
    }
    return report;
})()
