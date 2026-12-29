import type { Store } from '../../core/storage.ts';
import { simFleet } from './sim-fleet.ts';
import { textOf } from '../sim/model.ts';
import { parseNeeds, simVehicleTypes } from '../sim/needs.ts';
import { duration } from './native-view.ts';
import { availableColumns, orderedKeys } from './options.ts';
import type { Item, Text } from './types.ts';

// A native load-more link and distance controls can fill a short pane. Move
// only its own scroll position, and stop following the row once the player scrolls.
export function revealVehicles(body: HTMLElement) {
    const panel = body.closest<HTMLElement>('.mw-panel')!;
    let automatic = 0;
    // Browser scroll anchoring also moves the list when the filters wrap. Let only
    // one mechanism position the first row until the player takes over.
    // A taller panel can also clamp the previous offset to its new scroll range.
    const manual = () => Math.abs(panel.scrollTop - Math.min(automatic, panel.scrollHeight - panel.clientHeight)) > 1;
    const onScroll = () => { if (manual()) stop(); };
    const stop = () => {
        resize.disconnect();
        panel.removeEventListener('scroll', onScroll);
        panel.style.removeProperty('overflow-anchor');
    };
    const resize = new ResizeObserver(() => {
        if (!panel.clientHeight) return;
        if (manual() || panel.contains(body.ownerDocument.activeElement)) return stop();
        const row = body.querySelector('#mission-form input.vehicle_checkbox')?.closest('tr');
        if (!row?.clientHeight) return;
        const first = row.getBoundingClientRect();
        let end = first.bottom;
        // Leave the category strip visible when it fits above the first few choices.
        if (panel.clientHeight < 320 && !body.hasAttribute('data-sim-mode')) {
            const tabs = body.querySelector('#tabs')?.getBoundingClientRect();
            const top = tabs?.height && first.bottom - tabs.top + 3 <= panel.clientHeight ? tabs.top : first.top;
            let next = row.nextElementSibling;
            for (let i = 1; i < 3 && next?.querySelector('input.vehicle_checkbox'); i++, next = next.nextElementSibling) {
                const rect = next.getBoundingClientRect();
                if (!rect.height || rect.bottom - top + 3 > panel.clientHeight) break;
                end = rect.bottom;
            }
        }
        const bottom = end - panel.getBoundingClientRect().bottom;
        const offset = Math.ceil(panel.scrollTop + bottom + 3);
        // Keep the filters intact if only the bottom edge of an extra row would be clipped.
        panel.scrollTop = end > first.bottom && offset <= (body.querySelector('.mw-filters label')?.clientHeight ?? 0) + 4 ? 0 : Math.max(0, offset);
        automatic = panel.scrollTop;
    });
    panel.style.setProperty('overflow-anchor', 'none');
    panel.addEventListener('scroll', onScroll);
    resize.observe(panel);
    return stop;
}

// Keep Bootstrap's tab list and handlers in place. Only change how the links wrap.
function categoryStrip(tabs: HTMLElement, t: Text) {
    const button = tabs.ownerDocument.createElement('button');
    button.type = 'button';
    button.className = 'mw-categories';
    button.hidden = true;
    button.title = t('option.expandCategories');
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-controls', tabs.id);
    button.setAttribute('aria-expanded', 'false');
    tabs.before(button);
    let frame = 0;
    function measure() {
        frame = 0;
        if (button.getAttribute('aria-expanded') === 'true') {
            button.hidden = !tabs.clientWidth;
            return;
        }
        // Count the space the toggle itself would give back.
        const fits = !tabs.clientWidth || tabs.scrollWidth <= tabs.clientWidth + button.offsetWidth + 1;
        if (fits && tabs.ownerDocument.activeElement === button) {
            (tabs.querySelector<HTMLElement>('li.active a') ?? tabs.querySelector('a'))?.focus({ preventScroll: true });
        }
        button.hidden = fits;
    }
    function schedule() {
        if (!frame) frame = requestAnimationFrame(measure);
    }
    // Category text and web fonts can change the content width without resizing the strip.
    const resize = new ResizeObserver(schedule);
    function observe() {
        resize.disconnect();
        resize.observe(tabs);
        for (const item of tabs.children) resize.observe(item);
        schedule();
    }
    const items = new MutationObserver(observe);
    items.observe(tabs, { childList: true });
    observe();
    const close = (link: HTMLElement | null) => {
        button.setAttribute('aria-expanded', 'false');
        schedule();
        if (!link) return;
        const box = link.getBoundingClientRect();
        const strip = tabs.getBoundingClientRect();
        if (box.left < strip.left || box.right > strip.right) tabs.scrollLeft += box.left - strip.left;
    };
    button.onclick = () => {
        if (button.getAttribute('aria-expanded') === 'true') close(tabs.querySelector('li.active a'));
        else {
            button.focus({ preventScroll: true });
            button.setAttribute('aria-expanded', 'true');
        }
    };
    const choose = (event: MouseEvent) => {
        const link = (event.target as Element).closest<HTMLElement>('a');
        if (link && button.getAttribute('aria-expanded') === 'true') close(link);
    };
    const escape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
        event.preventDefault();
        event.stopPropagation();
        close(tabs.querySelector('li.active a'));
        button.focus();
    };
    tabs.addEventListener('click', choose);
    tabs.addEventListener('keydown', escape);
    button.onkeydown = escape;
    return {
        tabs,
        dispose() {
            cancelAnimationFrame(frame);
            resize.disconnect();
            items.disconnect();
            tabs.removeEventListener('click', choose);
            tabs.removeEventListener('keydown', escape);
            button.remove();
        },
    };
}

/** Use our own attributes for filtering. Native tab classes, form state and sorting stay intact. */
export function filters(doc: Document, body: HTMLElement, item: Item, t: Text, store: Store, layout: string) {
    const rules = item.panel === 'aao';
    const target = body.querySelector<HTMLElement>(rules ? '#mission-aao-group' : '#mission-form');
    if (!target) return () => {};
    // The vehicle panel has its own level-two heading in v2.
    const headings = body.querySelectorAll(':is([data-field=distance] h4, h4#h2_free_vehicles):not([aria-level])');
    for (const heading of headings) heading.setAttribute('aria-level', '3');
    const headers: HTMLElement[] = [];
    const searches = target.querySelectorAll<HTMLInputElement>('.mission_vehicle_search_input:not([placeholder])');
    for (const field of searches) field.placeholder = t('option.search');
    if (!rules) {
        for (const cell of target.querySelectorAll('thead th[aria-label]:empty')) {
            const text = Object.assign(doc.createElement('span'), { className: 'mw-header-text', textContent: cell.getAttribute('aria-label') });
            headers.push(text);
            cell.append(text);
        }
    }
    const enabled = (key: string) => !item.disabledOptions?.includes(key);
    const tools = Object.assign(doc.createElement('div'), { className: 'mw-filters' });
    const text = (key: string) => t('option.' + key);
    function input(key: string, type = 'checkbox') {
        const node = Object.assign(doc.createElement('input'), { type });
        const title = text(key);
        node.setAttribute('aria-label', title);
        node.dataset.filter = key;
        if (type === 'checkbox') {
            const label = doc.createElement('label');
            label.append(node, ' ' + title);
            if (enabled(key)) tools.append(label);
        } else {
            node.placeholder = title;
            if (type === 'number') { node.min = '0'; node.step = 'any'; }
            if (enabled(key)) tools.append(node);
        }
        return node;
    }
    const search = input('search', 'search');
    const customSearch = item.simMode || !target.querySelector('.mission_vehicle_search_input');
    if (!customSearch) search.remove();
    const available = input(rules ? 'match' : 'available');
    const selected = rules ? null : input('selected');
    const matching = rules ? null : input('matching');
    const travel = rules || !enabled('travel') ? null : input('travel', 'number');
    const distance = rules || !enabled('travel') ? null : input('distance', 'number');
    const service = doc.createElement('select');
    service.setAttribute('aria-label', text('organisation'));
    service.append(Object.assign(doc.createElement('option'), { value: '', textContent: text('organisation') }));
    const services = new Set<string>();
    const columns = orderedKeys(availableColumns, item.columns);
    const customColumns = item.columns?.length || item.hiddenColumns?.length;
    const collapsed = doc.createElement('button');
    const expand = doc.createElement('button');
    if (rules) {
        body.dataset.groups = String(!!item.groupAAO);
        body.style.setProperty('--mw-columns', String(item.aaoColumns ?? 4));
        body.toggleAttribute('data-mw-no-badges', !enabled('indicators'));
        body.toggleAttribute('data-mw-keys', enabled('shortcuts'));
        if (enabled('collapse')) {
            collapsed.type = 'button';
            collapsed.title = text('collapse');
            collapsed.setAttribute('aria-label', collapsed.title);
            collapsed.textContent = '−';
            collapsed.setAttribute('aria-expanded', 'true');
            collapsed.onclick = () => {
                const hide = body.toggleAttribute('data-mw-folded');
                collapsed.textContent = hide ? '+' : '−';
                collapsed.setAttribute('aria-expanded', String(!hide));
            };
            tools.append(collapsed);
        }
        if (item.view === 'compact') {
            expand.type = 'button';
            const key = 'mission.aaoExpanded.' + layout;
            const saved = store.get(key);
            const display = (open: boolean) => {
                body.toggleAttribute('data-mw-expanded', open);
                expand.title = expand.textContent = text(open ? 'less' : 'expand');
                expand.setAttribute('aria-expanded', String(open));
            };
            display(typeof saved === 'boolean' ? saved : item.aaoExpanded ?? false);
            expand.onclick = () => {
                const open = expand.getAttribute('aria-expanded') !== 'true';
                display(open);
                store.set(key, open);
            };
            tools.append(expand);
        }
    }
    body.toggleAttribute('data-mw-no-search', !enabled('search'));
    if (tools.childElementCount) body.prepend(tools);
    let strip: ReturnType<typeof categoryStrip> | undefined;
    const fleet = item.simMode && matching && selected ? simFleet(body, tools, search, matching, selected, t) : null;
    let frame = 0;
    function apply() {
        frame = 0;
        const phrase = search.value.trim().toLocaleLowerCase();
        if (rules) {
            let matching = 0, total = 0, shown = 0, pending = 0;
            for (const button of target!.querySelectorAll<HTMLElement>('.aao_btn, a.aao')) {
                const id = button.getAttribute('aao_id') || button.id.replace(/^aao_/u, '');
                const badge = (id && doc.getElementById('available_aao_' + id))
                    || button.querySelector('.label-success, .label-warning, .label-danger') || button.querySelector('.label-default');
                const disabled = button.classList.contains('aao_btn-disabled');
                const match = badge?.classList.contains('label-success') && !disabled;
                if (disabled || badge?.classList.contains('label-default')) pending++;
                button.toggleAttribute('data-mw-filtered', (available.checked && !match)
                    || (!!phrase && !(button.title + ' ' + textOf(button)).toLocaleLowerCase().includes(phrase)));
                total++;
                if (match) matching++;
                if (!button.hasAttribute('data-mw-filtered')) shown++;
            }
            // Reveal matches without changing Bootstrap's active tab or duplicating native controls.
            body.toggleAttribute('data-mw-searching', !!phrase);
            body.toggleAttribute('data-mw-many', total > 48);
            if (item.simMode) body.dispatchEvent(new CustomEvent('mw-rule-counts', { detail: { matching, total, shown, pending: total > 0 && pending === total } }));
            return;
        }
        const tabs = body.querySelector<HTMLElement>('#tabs');
        if (tabs !== strip?.tabs) {
            strip?.dispose();
            strip = tabs ? categoryStrip(tabs, t) : undefined;
        }
        const types = new Set<number>();
        const notice = doc.getElementById('missing_text');
        if ((matching?.checked || fleet) && notice && !notice.hidden && notice.style.display !== 'none' && !notice.classList.contains('hidden')) {
            const { typesByLabel, normalize } = simVehicleTypes(doc.location.hostname);
            for (const need of parseNeeds(notice).vehicles) {
                for (const type of typesByLabel.get(normalize(need.label)) ?? []) types.add(type);
            }
        }
        fleet?.begin(types.size > 0 && !!target!.querySelector('input.vehicle_checkbox[vehicle_type_id]'));
        const picked = fleet && body.querySelector('.mw-picked');
        let focusIndex = -1, checked = 0;
        let hasDistance = false;
        let hasTravel = false;
        for (const box of target!.querySelectorAll<HTMLInputElement>('input.vehicle_checkbox, input[name="vehicle_ids[]"]')) {
            const row = box.closest('tr');
            if (!row) continue;
            const organisation = row.dataset.organisation || row.dataset.organization || box.dataset.organisation || box.dataset.organization
                || row.getAttribute('organisation') || row.getAttribute('organization');
            if (organisation && !services.has(organisation)) {
                services.add(organisation);
                service.append(Object.assign(doc.createElement('option'), { value: organisation, textContent: organisation }));
                if (enabled('organisation') && !tools.contains(service)) {
                    tools.append(service);
                    if (!tools.parentElement) body.prepend(tools);
                }
            }
            const km = Number.parseFloat(row.dataset.distance || box.dataset.distance || '');
            const seconds = duration(textOf(row.querySelector('[class*="alarm_distance_"]')));
            if (seconds !== undefined) hasTravel = true;
            if (Number.isFinite(km)) hasDistance = true;
            const reserved = picked && box.checked && !selected?.checked;
            if (reserved && box === doc.activeElement) focusIndex = checked;
            if (box.checked) checked++;
            const match = types.has(Number(box.getAttribute('vehicle_type_id') || NaN));
            const filtered = reserved || (available.checked && box.disabled) || (!!selected?.checked && !box.checked)
                || (matching?.checked && !match)
                || (service.value && service.value !== organisation)
                || (travel?.value && (seconds === undefined || seconds > travel.valueAsNumber * 60))
                || (distance?.value && (!Number.isFinite(km) || km > distance.valueAsNumber))
                || (phrase && ![row.textContent, row.getAttribute('vehicle_type'), row.getAttribute('building'), fleet ? fleet.originalLabel(box) : box.getAttribute('aria-label')]
                    .join(' ').toLocaleLowerCase().includes(phrase));
            row.toggleAttribute('data-mw-filtered', !!filtered);
            fleet?.sync(row, box, !!filtered, match, km);
        }
        if (focusIndex >= 0) picked?.querySelectorAll('button')[focusIndex]?.focus({ preventScroll: true });
        fleet?.finish();
        if (travel) travel.hidden = !hasTravel;
        if (distance) distance.hidden = !hasDistance;
        if (customColumns) {
            for (const row of target!.querySelectorAll<HTMLTableRowElement>('table[id^="vehicle_show_table_"] tr')) {
                if (row.cells.length !== 5 || [...row.cells].some(cell => cell.colSpan !== 1)) continue;
                if (!row.classList.contains('mw-columns')) row.classList.add('mw-columns');
                for (const [i, cell] of [...row.cells].entries()) {
                    const key = availableColumns[i];
                    cell.style.setProperty('--mw-order', String(columns.indexOf(key)));
                    cell.dataset.mwColumn = key;
                    cell.toggleAttribute('data-mw-filtered', key !== 'check' && !!item.hiddenColumns?.includes(key));
                }
            }
        }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(apply); };
    const header = rules ? new ResizeObserver(([entry]) => {
        body.style.setProperty('--mw-filter-height', entry.borderBoxSize[0].blockSize + 'px');
    }) : null;
    header?.observe(tools);
    function resetRules() {
        const panel = body.closest('.mw-panel');
        if (panel) panel.scrollTop = 0;
        target!.scrollLeft = 0;
    }
    function chooseCategory(event: Event) {
        if (!(event.target as Element).closest('#aao-tabs a[href^="#"]')) return;
        resetRules();
        if (search.value) {
            search.value = '';
            search.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }
    if (rules) {
        tools.addEventListener('input', resetRules);
        target.addEventListener('click', chooseCategory);
    }
    tools.addEventListener('input', schedule);
    target.addEventListener('change', schedule);
    // When the game hides a group leader, transfer its heading to the next visible row.
    // Ignore style updates on individual cells, including our own column ordering.
    const visibility = ['hidden', 'style', 'class'];
    const observer = new MutationObserver(records => {
        if (!fleet || records.some(({ attributeName, target }) =>
            !attributeName || !visibility.includes(attributeName) || target instanceof HTMLTableRowElement)) schedule();
    });
    observer.observe(target, { childList: true, subtree: true, characterData: !rules,
        attributeFilter: rules ? ['class'] : ['disabled', 'checked', 'data-distance', 'vehicle_type_id', 'vehicle_type', 'building',
            'data-organization', 'data-organisation', 'organization', 'organisation', ...(fleet ? visibility : [])] });
    if (fleet) target.addEventListener('mw-picks', schedule);
    // The native panel tracks inserts and replacements as well as changes to the current notice.
    if (!rules) target.addEventListener('mw-needs', schedule);
    apply();
    return () => {
        observer.disconnect();
        header?.disconnect();
        target.removeEventListener('click', chooseCategory);
        tools.removeEventListener('input', resetRules);
        target.removeEventListener('mw-picks', schedule);
        target.removeEventListener('mw-needs', schedule);
        strip?.dispose();
        fleet?.dispose();
        for (const heading of headings) heading.removeAttribute('aria-level');
        for (const text of headers) text.remove();
        for (const field of searches) field.removeAttribute('placeholder');
        cancelAnimationFrame(frame);
        target.removeEventListener('change', schedule);
        for (const node of target.querySelectorAll<HTMLElement>('[data-mw-filtered],[data-mw-column],tr.mw-columns')) {
            node.removeAttribute('data-mw-filtered');
            node.removeAttribute('data-mw-column');
            node.style.removeProperty('--mw-order');
            node.classList.remove('mw-columns');
        }
    };
}

export const filterCss = `
.mw-header-text { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden; }
.mw-filters { display:flex; flex-wrap:wrap; align-items:center; gap:4px 8px; margin-bottom:5px; font-size:12px; }
.mw-filters > :is(input, select, button), .mw-reply-templates select {
    color:var(--lssr-text); background:var(--lssr-surface); border:1px solid var(--lssr-field);
    border-radius:var(--lssr-radius); min-height:26px; padding:2px 6px; font:inherit; }
.mw-filters > input { min-width:85px; width:120px; flex:1 1 105px; }
.mw-filters label { margin:0; display:flex; align-items:center; gap:3px; min-height:24px; font-weight:normal; cursor:pointer; }
.mw-filters input[type=checkbox] { margin:0; }
.mw-live :is([data-mw-filtered], [hidden]), .mw-live[data-mw-no-search] .mission_vehicle_search_input,
.mw-live[data-mw-folded] > :not(.mw-filters), .mw-live[data-mw-no-badges] .aao_btn .label { display:none !important; }
.mw-live[data-mw-keys] .aao_btn[accesskey]:not([accesskey=''])::after { content:' [' attr(accesskey) ']'; }
.mw-live[data-view=compact]:not([data-mw-expanded]) #mission_aao_no_category { flex-wrap:nowrap; overflow-x:auto; scrollbar-width:thin; }
.mw-live[data-view=compact]:not([data-mw-expanded]) #mission_aao_no_category .aao_btn { flex:none; white-space:nowrap; }
/* Bootstrap column wrappers and clearfix boxes must not occupy grid cells. */
.mw-live[data-view=table] #mission_aao_no_category,
.mw-live[data-view=table] #aao_without_category:has(.aao_btn),
#mw-area .mw-live[data-view=table] #mission-aao-group .tab-pane > .row,
#mw-area .mw-live[data-panel=aao][data-view=table][data-mw-searching] #mission-aao-group .tab-content {
    display:grid; grid-template-columns:repeat(var(--mw-columns),minmax(0,1fr)); gap:4px; margin:0; }
.mw-live[data-view=table] #mission_aao_no_category > .aao-tab,
.mw-live[data-view=table] #mission-aao-group .tab-pane > .row > div { display:contents; }
.mw-live[data-view=table] #aao_without_category:has(.aao_btn),
.mw-live[data-view=table] #mission-aao-group .tab-pane { float:none; width:100%; padding:0; }
.mw-live[data-view=table] #mission-aao-group br,
.mw-live[data-view=table] #mission-aao-group .row::before,
.mw-live[data-view=table] #mission-aao-group .row::after { display:none; }
.mw-live[data-groups=true] #mission-aao-group .tab-pane { display:block; opacity:1; }
.mw-live[data-groups=true] #aao-tabs { display:none; }
.mw-live #mission-form tr.mw-columns { display:flex; width:100%; align-items:center; }
.mw-live #mission-form tr.mw-columns > * { order:var(--mw-order); min-width:0; flex:1 1 0; overflow-wrap:anywhere; }
.mw-live #mission-form tr.mw-columns > :is([data-mw-column=check],[data-mw-column=status]) { flex:0 0 32px; }
`;
