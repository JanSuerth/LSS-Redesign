    // The game's maximum distance choices for vehicles and aircraft sit at the foot of the left column, far from the
    // vehicle list they filter. They move behind a gear button at the end of the vehicle categories, the list's other
    // filter, and open in a panel between the categories and the list. The choices stay the game's own links, which reload the mission with the new distance; the button's
    // name and tooltip carry the current values. The game's copies for extra small screens stay where they are.
    function mountDistanceMenu() {
        const groups = [...document.querySelectorAll('#col_left :is(#group_max_distance, #group_aircraft_max_distance)')];
        const categories = document.querySelector('#vehicle_list_step > #tabs');
        if (!groups.length || !categories) return () => {};
        const [name, aircraft] = {
            de: ['Maximale Entfernung', 'Luftfahrzeuge'],
            nl: ['Maximale afstand', 'Luchtvaartuigen'],
        }[gameTextLanguage()] ?? ['Maximum distance', 'Aircraft'];

        const panel = document.createElement('div');
        panel.id = 'lssw-distance-panel';
        panel.className = 'lssw-distance-panel';
        panel.hidden = true;
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'lssw-distance-toggle';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-controls', panel.id);
        // A gear drawn from circles: a ring, eight teeth from a dashed outer stroke, and the hub.
        toggle.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" '
            + 'stroke="currentColor"><circle cx="12" cy="12" r="6.5" stroke-width="2"/>'
            + '<circle cx="12" cy="12" r="8.5" stroke-width="3" stroke-dasharray="3.34 3.34"/>'
            + '<circle cx="12" cy="12" r="2.2" stroke-width="2"/></svg>';

        // Each group returns to its place when the layout lets go.
        const places = groups.map(group => {
            const mark = document.createComment('lssw-distance');
            group.before(mark);
            return [group, mark];
        });
        panel.append(...groups);
        // The categories and the gear share a row; the game's list moves unchanged and returns on teardown.
        const filters = document.createElement('div');
        filters.className = 'lssw-vehicle-filters';
        categories.before(filters);
        filters.append(categories, toggle);
        filters.after(panel);

        const describe = () => {
            const values = groups.map(group => group.querySelector('.btn-success')?.textContent.trim()).filter(Boolean);
            const text = values.length ? `${name}: ${values[0]}${values[1] ? `, ${aircraft} ${values[1]}` : ''}` : name;
            toggle.setAttribute('aria-label', text);
            toggle.title = text;
        };
        describe();
        toggle.addEventListener('click', () => {
            const open = toggle.getAttribute('aria-expanded') !== 'true';
            toggle.setAttribute('aria-expanded', String(open));
            panel.hidden = !open;
        });
        // Escape closes the open panel from inside it and returns to the gear.
        const onKey = event => {
            if (event.key !== 'Escape' || panel.hidden) return;
            panel.hidden = true;
            toggle.setAttribute('aria-expanded', 'false');
            toggle.focus();
        };
        panel.addEventListener('keydown', onKey);

        return () => {
            panel.removeEventListener('keydown', onKey);
            for (const [group, mark] of places) {
                if (mark.parentNode) mark.replaceWith(group);
            }
            panel.remove();
            if (filters.parentNode) filters.replaceWith(categories);
        };
    }
