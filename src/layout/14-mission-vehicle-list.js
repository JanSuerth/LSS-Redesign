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

    function mountTravelTimes() {
        const cellSelector = 'td[class^="alarm_distance"], td[class*=" alarm_distance"]';
        const root = document.getElementById('mission-form') ?? documentBody;
        const tables = new Set();
        const render = () => {
            for (const cell of root.querySelectorAll(`table[id^="vehicle_show_table_"] > tbody > tr > :is(${cellSelector})`)) {
                const short = shortTravelTime(cell.textContent.trim());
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
        };
    }
