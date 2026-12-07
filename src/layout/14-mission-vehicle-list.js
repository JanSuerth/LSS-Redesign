    // Arrival times in the vehicle list read as m:ss or h:mm:ss. The game's own text ("02 Min. 14 Sek.",
    // "00 minuten 34 seconden") stays in the cell, so screen readers and the game's column sorting keep reading it;
    // the short form is CSS generated content with an empty alternative text. A time that does not read as two or
    // three numbers in the order hours, minutes, seconds keeps the game's text.
    function shortTravelTime(text) {
        if (!/^[\d\s\p{L}.]+$/u.test(text)) return undefined;
        const parts = text.match(/\d+/g)?.map(Number);
        if (!parts || parts.length < 2 || parts.length > 3 || parts.slice(1).some(part => part > 59)) return undefined;
        const [first, ...rest] = parts;
        return [String(first), ...rest.map(part => String(part).padStart(2, '0'))].join(':');
    }

    // The game's arrival countdown of vehicles en route ("00:07:55") reads as m:ss or h:mm:ss, like the times above.
    function shortClock(text) {
        const parts = /^(\d{1,3}):(\d{2}):(\d{2})$/u.exec(text)?.slice(1).map(Number);
        if (!parts || parts[1] > 59 || parts[2] > 59) return undefined;
        const [hours, minutes, seconds] = parts;
        const pad = part => String(part).padStart(2, '0');
        return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
    }

    function mountTravelTimes() {
        const timeCells = 'td[class^="alarm_distance"], td[class*=" alarm_distance"]';
        const root = document.getElementById('iframe-inside-container') ?? documentBody;
        const tables = new Set();
        const columnTables = new Set();
        /** @type {Array<[string, (text: string) => string | undefined]>} */
        const sources = [
            [`#mission-form table[id^="vehicle_show_table_"] > tbody > tr > :is(${timeCells})`, shortTravelTime],
            ['#mission_vehicle_driving > tbody > tr > td[sortvalue][id]', shortClock],
        ];
        const render = () => {
            // Which column layout a vehicle table has, as an attribute for the styles: "timed" when its fourth
            // column is the game's arrival time, "native" when the game's five columns have nothing added. A CSS
            // :has() on the table did the same, but made every change of a time recalculate the whole table's styles.
            for (const table of root.querySelectorAll('#mission-form table[id^="vehicle_show_table_"]')) {
                const rows = [...table.querySelectorAll(':scope > tbody > tr:first-child')];
                const timed = rows.some(row => row.children[3]?.matches(timeCells));
                const columns = timed ? (rows.some(row => row.children.length > 5) ? 'timed' : 'native') : null;
                if (table.getAttribute('data-lssw-columns') !== columns) {
                    if (columns) table.setAttribute('data-lssw-columns', columns);
                    else table.removeAttribute('data-lssw-columns');
                }
                columnTables.add(table);
            }
            for (const [selector, shorten] of sources) for (const cell of root.querySelectorAll(selector)) {
                const short = shorten(cell.textContent.trim());
                if (short === undefined) cell.removeAttribute('data-lssw-time');
                else if (cell.getAttribute('data-lssw-time') !== short) cell.setAttribute('data-lssw-time', short);
                const table = cell.closest('table');
                if (table && !tables.has(table)) {
                    tables.add(table);
                    // The cell's own font size is 0 to hide the game's text; the short form uses the table's.
                    table.style.setProperty('--lssw-time-size', getComputedStyle(table).fontSize);
                }
            }
        };
        let frame;
        const observer = new MutationObserver(() => {
            if (frame !== undefined) return;
            frame = requestAnimationFrame(() => {
                frame = undefined;
                render();
            });
        });
        observer.observe(root, { subtree: true, childList: true, characterData: true });
        render();
        return () => {
            observer.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            for (const cell of root.querySelectorAll('[data-lssw-time]')) cell.removeAttribute('data-lssw-time');
            for (const table of tables) table.style.removeProperty('--lssw-time-size');
            for (const table of columnTables) table.removeAttribute('data-lssw-columns');
        };
    }

    // The vehicles the player has picked appear as chips at the start of the dispatch bar, so the selection stays in
    // view while the list scrolls. Each chip is a button that clears the game's own checkbox; the game keeps the
    // selection, its counter and its dispatch. The row stays the click target in the list and gets a mark there too.
    function mountPickedVehicles() {
        const bar = document.getElementById('container_navbar_alarm');
        if (!bar) return () => {};
        const { code } = missionResourceLabels();
        const [title, remove, clearText] = {
            de: ['Ausgewählte Fahrzeuge', ['', ' abwählen'], 'Auswahl aufheben'],
            nl: ['Geselecteerde voertuigen', ['', ' deselecteren'], 'Selectie wissen'],
        }[code] ?? ['Selected vehicles', ['Deselect ', ''], 'Clear selection'];
        const selector = ':is(#mission-form, #occupied) input.vehicle_checkbox:checked:enabled';
        const group = document.createElement('div');
        group.className = 'lssw-picked';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', title);
        group.hidden = true;
        // The chips scroll sideways in their own strip; clearing stays beside it, outside the scrolling area.
        const list = document.createElement('div');
        list.className = 'lssw-picked-list';
        const clear = createButton(clearText, 'lssw-picked-clear');
        group.append(list, clear);
        // Below the open needs, when they are shown, and above the game's buttons.
        const needs = bar.querySelector(':scope > .lssw-open-strip');
        if (needs) needs.after(group);
        else bar.prepend(group);
        const chips = new Map();
        // Where focus goes once the chips it was on are gone.
        const dispatchTarget = '#mission_alarm_btn, [type="submit"], button:not(.lssw-picked-chip, .lssw-picked-clear)';
        const vehicleName = checkbox => {
            const row = checkbox.closest('tr');
            const label = row?.querySelector('.mission_vehicle_label') ?? row?.querySelector(`label[for="${CSS.escape(checkbox.id)}"]:not(:has(.building_list_fms))`);
            return (label?.textContent ?? checkbox.getAttribute('aria-label') ?? checkbox.value).trim().replace(/\s+/gu, ' ');
        };
        const createChip = checkbox => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'lssw-picked-chip';
            const status = document.createElement('span');
            status.setAttribute('aria-hidden', 'true');
            // The button's name is the visible vehicle name with the action as hidden text around it, so the
            // name a speech user reads out also matches.
            const [before, after] = remove.map(text => {
                const part = document.createElement('span');
                part.className = 'lssw-picked-action';
                part.textContent = text;
                return part;
            });
            const name = document.createElement('span');
            name.className = 'lssw-picked-name';
            const mark = document.createElement('span');
            mark.className = 'lssw-picked-remove';
            mark.setAttribute('aria-hidden', 'true');
            mark.textContent = '✕';
            chip.append(status, before, name, after, mark);
            chip.addEventListener('click', () => {
                const items = [...list.children];
                const index = items.indexOf(chip);
                const next = items[index + 1] ?? items[index - 1];
                if (checkbox.checked && !checkbox.disabled) checkbox.click();
                render();
                const target = /** @type {HTMLElement | null} */ (next?.isConnected ? next
                    : bar.querySelector(dispatchTarget));
                target?.focus();
            });
            return chip;
        };
        // One deliberate click clears the selection through the game's own checkboxes, as each chip does; it never
        // dispatches. Focus moves to the dispatch button once the chips are gone.
        clear.addEventListener('click', () => {
            for (const checkbox of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll(selector))) {
                if (checkbox.checked && !checkbox.disabled) checkbox.click();
            }
            render();
            /** @type {HTMLElement | null} */ (bar.querySelector(dispatchTarget))?.focus();
        });
        const render = () => {
            const picked = [...document.querySelectorAll(selector)];
            const keep = new Set(picked);
            for (const [checkbox, chip] of chips) {
                if (!keep.has(checkbox)) {
                    chip.remove();
                    chips.delete(checkbox);
                }
            }
            picked.forEach((checkbox, index) => {
                let chip = chips.get(checkbox);
                if (!chip) {
                    chip = createChip(checkbox);
                    chips.set(checkbox, chip);
                }
                const name = vehicleName(checkbox);
                const [status, , label] = chip.children;
                const fms = checkbox.closest('tr')?.querySelector('.building_list_fms');
                status.className = fms ? `lssw-picked-status ${[...fms.classList].filter(name => name.startsWith('building_list_fms')).join(' ')}` : 'lssw-picked-status';
                status.textContent = fms?.textContent.trim() ?? '';
                status.hidden = !fms;
                if (label.textContent !== name) label.textContent = name;
                if (list.children[index] !== chip) list.insertBefore(chip, list.children[index] ?? null);
            });
            group.hidden = picked.length === 0;
        };
        let frame;
        const queue = () => {
            frame ??= requestAnimationFrame(() => {
                frame = undefined;
                render();
            });
        };
        const observer = new MutationObserver(records => {
            if (records.some(({ target }) => !group.contains(target))) queue();
        });
        const form = document.getElementById('mission-form');
        if (form) observer.observe(form, { subtree: true, childList: true, attributes: true, attributeFilter: ['checked', 'disabled'] });
        // The game updates its selected counter after its own selections, such as a dispatch rule.
        observer.observe(bar, { subtree: true, childList: true, characterData: true });
        const onSelection = event => {
            if (event.target instanceof Element && event.target.closest('input.vehicle_checkbox, #mission-aao-group, #mission-form')) queue();
        };
        for (const type of ['change', 'click']) documentBody.addEventListener(type, onSelection, true);
        render();
        return () => {
            observer.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            for (const type of ['change', 'click']) documentBody.removeEventListener(type, onSelection, true);
            group.remove();
        };
    }
