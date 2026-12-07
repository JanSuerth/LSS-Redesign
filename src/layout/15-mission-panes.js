    // From 1200px of mission width the game puts the dispatch rules and the vehicle list side by side. There the
    // window itself stops scrolling, so the mission header stays in view; instead each list scrolls in its own area:
    // on the left the dispatch rules in a box of their own under the facts, and below them the vehicles en route and
    // at the mission; on the
    // right only the vehicle table, under the dispatch buttons, the categories and its own heading. The areas end
    // above the game's fixed dispatch bar, so a list never moves when another one scrolls or grows. The dispatch
    // rules can be collapsed at every width, which leaves the vehicles more room; the choice is kept per game
    // address in the game's own storage. Below 1200px, or when a window is too low for two areas, the window
    // scrolls as before and the wrappers do not take part in the layout.
    function mountMissionPanes(columns) {
        const left = columns?.querySelector(':scope > #col_left');
        const right = columns?.querySelector(':scope > #col_right');
        const rules = left?.querySelector(':scope > #mission-aao-group');
        if (!left || !right || !rules) return () => {};
        const container = document.getElementById('iframe-inside-container');
        const bar = document.getElementById('container_navbar_alarm');
        const storageKey = 'lssw-aao-collapsed';
        const minimum = 200;

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'lssw-disclosure lssw-rules-toggle';
        toggle.textContent = { de: 'AAO', en: 'Dispatch rules', nl: 'Uitrukvoorstellen' }[gameTextLanguage()];
        if (rules.id) toggle.setAttribute('aria-controls', rules.id);
        const collapse = collapsed => {
            toggle.setAttribute('aria-expanded', String(!collapsed));
            rules.classList.toggle('lssw-rules-collapsed', collapsed);
        };
        try {
            collapse(localStorage.getItem(storageKey) === '1');
        } catch {
            collapse(false);
        }

        // The facts come first, then a box with the toggle as its header and the dispatch rules, which scroll inside
        // the box; the rest are the vehicles at the mission. The game's nodes move unchanged, so their handlers and
        // live updates stay; nodes added later join the nearest area.
        const facts = document.createElement('div');
        facts.className = 'lssw-pane lssw-pane-facts';
        const box = document.createElement('div');
        box.className = 'lssw-rules-box';
        const units = document.createElement('div');
        units.className = 'lssw-pane lssw-pane-units';
        const nodes = [...left.childNodes];
        const split = nodes.indexOf(rules);
        facts.append(...nodes.slice(0, split));
        box.append(toggle, rules);
        units.append(...nodes.slice(split + 1));
        left.append(facts, box, units);
        const wrappers = [facts, box, units];
        const adopt = () => {
            for (const node of [...left.childNodes]) {
                if (wrappers.includes(/** @type {HTMLDivElement} */ (node))) continue;
                if (node.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING) facts.append(node);
                else units.append(node);
            }
        };

        // Each area ends above the dispatch bar. Its top only moves when something above it changes size, so those
        // elements are observed rather than the lists themselves.
        let frame;
        let active = false;
        const schedule = () => {
            frame ??= requestAnimationFrame(measure);
        };
        const above = () => {
            const watched = new Set(/** @type {Element[]} */ ([bar]));
            // Inside the vehicle step, the controls above the list (the categories and the distance panel) count too.
            for (const child of document.getElementById('vehicle_list_step')?.children ?? []) {
                if (!child.matches('.tab-content')) watched.add(child);
            }
            for (const node of [container?.children, right.children, document.getElementById('mission-form')?.children]) {
                for (const child of node ?? []) {
                    if (child === columns || child.id === 'mission-form' || child.id === 'vehicle_list_step') break;
                    watched.add(child);
                }
            }
            return [...watched].filter(Boolean);
        };
        const sizes = new ResizeObserver(schedule);
        let observed = [];
        const observe = () => {
            for (const node of observed) sizes.unobserve(node);
            observed = above();
            for (const node of observed) sizes.observe(node);
        };
        const set = (name, value) => {
            if (documentBody.style.getPropertyValue(name) !== value) documentBody.style.setProperty(name, value);
        };
        const measure = () => {
            frame = undefined;
            adopt();
            const step = document.getElementById('vehicle_list_step');
            // Only a table in the game's tab content can scroll on its own; other markup keeps the window scrolling.
            const list = step?.querySelector(':scope > .tab-content');
            let wide = innerWidth >= 1200 && Boolean(step && list && right.contains(step));
            // Tops as they are with the window scrolled to its start, where the areas are laid out.
            const offset = (container?.scrollTop ?? 0) + scrollY;
            const barTop = bar && getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().top : innerHeight;
            const bottom = Math.min(innerHeight, barTop) - 8;
            const leftHeight = Math.floor(bottom - left.getBoundingClientRect().top - offset);
            const rightHeight = step ? Math.floor(bottom - step.getBoundingClientRect().top - offset) : 0;
            const listHead = list?.querySelector(':scope > .tab-pane.active table > thead') ?? list?.querySelector('table > thead');
            const headHeight = Math.ceil(listHead?.getBoundingClientRect().height ?? 0);
            // The list itself needs room for a few rows below its sticky heading, whatever stands above it.
            const listHeight = list ? Math.floor(bottom - list.getBoundingClientRect().top - offset) - headHeight : 0;
            wide &&= leftHeight >= minimum && rightHeight >= minimum && listHeight >= minimum / 2;
            if (wide && !active) {
                if (container) container.scrollTop = 0;
                scrollTo({ top: 0, behavior: 'instant' });
            }
            if (wide) {
                set('--lssw-pane-left', `${leftHeight}px`);
                set('--lssw-pane-right', `${rightHeight}px`);
                // Focus inside the vehicle table scrolls clear of its sticky heading.
                set('--lssw-pane-head', `${headHeight}px`);
            }
            if (wide !== active) {
                active = wide;
                documentBody.classList.toggle('lssw-mission-panes', active);
                if (!active) for (const name of ['--lssw-pane-left', '--lssw-pane-right', '--lssw-pane-head']) {
                    documentBody.style.removeProperty(name);
                }
            }
        };
        toggle.addEventListener('click', () => {
            const collapsed = toggle.getAttribute('aria-expanded') === 'true';
            collapse(collapsed);
            try {
                if (collapsed) localStorage.setItem(storageKey, '1');
                else localStorage.removeItem(storageKey);
            } catch {
                // Without storage the choice lasts for this window.
            }
        });
        const structure = new MutationObserver(() => {
            observe();
            schedule();
        });
        for (const node of [container, right, document.getElementById('mission-form'), document.getElementById('vehicle_list_step'), left]) {
            if (node) structure.observe(node, { childList: true });
        }
        // A category switch changes the table, and with it the height of the sticky heading.
        const onClick = event => {
            if (event.target instanceof Element && event.target.closest('#tabs')) schedule();
        };
        right.addEventListener('click', onClick);
        addEventListener('resize', schedule);
        observe();
        measure();

        return () => {
            structure.disconnect();
            sizes.disconnect();
            right.removeEventListener('click', onClick);
            removeEventListener('resize', schedule);
            if (frame !== undefined) cancelAnimationFrame(frame);
            documentBody.classList.remove('lssw-mission-panes');
            for (const name of ['--lssw-pane-left', '--lssw-pane-right', '--lssw-pane-head']) documentBody.style.removeProperty(name);
            toggle.remove();
            for (const wrapper of wrappers) {
                if (wrapper.parentNode === left) wrapper.replaceWith(...wrapper.childNodes);
            }
            rules.classList.remove('lssw-rules-collapsed');
        };
    }

    // What the game and the layout show between the mission header and the columns (vehicle needs, care and supply
    // notes) goes into one box whose header collapses it, so the lists below get the room. The choice is kept per
    // game address like the dispatch rules, and the header repeats the needs' own count. Like the game's red notice
    // the box draws attention: red while vehicles are missing, yellow while needs are unchecked or only notes are
    // shown, green once all are covered; the count says the same in words. The needs' sort control sits in the
    // header, since it orders every list in the box. The game's flash messages and toasts stay outside. Nodes the
    // game or the layout add there later join the box.
    function mountMissionBriefing(columns, header) {
        const container = columns?.parentElement;
        if (!container || !header || header.parentElement !== container) return () => {};
        const storageKey = 'lssw-briefing-collapsed';
        const [label] = {
            de: ['Bedarf und Hinweise'],
            nl: ['Behoeften en meldingen'],
        }[gameTextLanguage()] ?? ['Requirements and notes'];
        const box = document.createElement('div');
        box.className = 'lssw-briefing';
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'lssw-disclosure lssw-briefing-toggle';
        const name = document.createElement('span');
        name.textContent = label;
        const badge = createBadge();
        badge.hidden = true;
        toggle.append(name, badge);
        const content = document.createElement('div');
        content.id = 'lssw-briefing-content';
        content.className = 'lssw-briefing-content';
        toggle.setAttribute('aria-controls', content.id);
        const head = document.createElement('div');
        head.className = 'lssw-briefing-head';
        const sortSlot = document.createElement('div');
        sortSlot.className = 'lssw-briefing-sort';
        head.append(toggle, sortSlot);
        box.append(head, content);
        const collapse = collapsed => {
            toggle.setAttribute('aria-expanded', String(!collapsed));
            content.hidden = collapsed;
        };
        try {
            collapse(localStorage.getItem(storageKey) === '1');
        } catch {
            collapse(false);
        }
        toggle.addEventListener('click', () => {
            const collapsed = !content.hidden;
            collapse(collapsed);
            try {
                if (collapsed) localStorage.setItem(storageKey, '1');
                else localStorage.removeItem(storageKey);
            } catch {
                // Without storage the choice lasts for this window.
            }
        });

        // The open needs strip in the dispatch bar leads back to the needs; that opens the box for this window first.
        const onBack = event => {
            if (content.hidden && event.target instanceof Element && event.target.closest('.lssw-open-strip .lssw-button')) collapse(false);
        };
        documentBody.addEventListener('click', onBack, true);

        // The box starts after the header and the game's message slots and ends at the columns.
        const kept = node => node instanceof Element && (node.matches('#flash_insert_point, #infoBox, #toast_layer, #lightbox_close_inside, script')
            || node.id.endsWith('sticky_header-heightdiv') || (node.matches('.clearfix') && !node.childNodes.length));
        let start = header;
        while (start.nextSibling && start.nextSibling !== columns && kept(start.nextSibling)) start = start.nextSibling;
        start.after(box);
        const adopt = () => {
            for (let node = box.nextSibling; node && node !== columns; node = box.nextSibling) {
                if (kept(node)) {
                    // A kept node after the box moves before it, so the box stays next to the columns.
                    box.before(node);
                    continue;
                }
                content.append(node);
            }
        };
        const visible = () => [...content.childNodes].some(node => (node.nodeType === Node.TEXT_NODE ? node.textContent.trim() !== ''
            : node instanceof Element && getComputedStyle(node).display !== 'none' && node.textContent.trim() !== ''));
        let frame;
        const render = () => {
            frame = undefined;
            adopt();
            box.hidden = !visible();
            // A hidden section (such as a scheduled preview replaced by the live needs) does not count.
            // The box's own collapsed state does not hide what it reports.
            const shown = selector => [...content.querySelectorAll(selector)].find(node => {
                const hidden = node.closest('[hidden]');
                return !hidden || hidden === content || !content.contains(hidden);
            });
            const count = shown('.lssw-summary-badge')?.textContent.trim() ?? '';
            if (badge.textContent !== count) badge.textContent = count;
            badge.hidden = !count;
            const status = /** @type {HTMLElement | undefined} */ (shown('.lssw-active-needs > summary > .lssw-summary-badge'));
            const missing = Number(status?.dataset.missing ?? 0);
            const state = !status ? 'notes' : status.dataset.open === 'false' ? 'done' : missing > 0 ? 'open' : 'unchecked';
            if (box.dataset.state !== state) box.dataset.state = state;
            const sorting = document.querySelector('.lssw-need-sort');
            if (sorting && sorting.parentElement !== sortSlot && content.querySelector('.lssw-needs-section')) sortSlot.append(sorting);
        };
        const schedule = () => {
            frame ??= requestAnimationFrame(render);
        };
        const observer = new MutationObserver(schedule);
        observer.observe(container, { childList: true });
        observer.observe(content, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
        render();

        return () => {
            observer.disconnect();
            documentBody.removeEventListener('click', onBack, true);
            if (frame !== undefined) cancelAnimationFrame(frame);
            adopt();
            const sorting = sortSlot.querySelector('.lssw-need-sort');
            box.replaceWith(...content.childNodes);
            // The needs place their sort control again on their next update; until then it stays by the notice.
            const notice = document.getElementById('missing_text');
            if (sorting && notice) notice.before(sorting);
            else sorting?.remove();
        };
    }
