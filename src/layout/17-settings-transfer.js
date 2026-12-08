    // Settings files. A file belongs to one edition and carries a schema number. Import accepts every
    // schema up to the current one: migrations bring older files forward, then each value passes the same check the
    // settings controls apply. Unknown, retired and invalid entries are skipped and the current value stays, so an
    // old file can never write a value a newer release does not understand.
    // The overview builds its settings before this part runs, so the rules are a function, not constants.
    /**
     * Derives the areas and the map layout from the view mode of a file that has none, as a schema 1 file or a file
     * from an installer without area storage. Under schema 1, First Responder ran only in restyled mission windows,
     * so the features follow the mode as well.
     * @param {Record<string, unknown>} settings
     */
    function areasFromMode(settings) {
        const mode = settings[modeKey];
        const hasAreas = [...settingAreas.map(areaKey), mapLayoutKey].some(key => Object.hasOwn(settings, key));
        if (hasAreas || typeof mode !== 'string' || !viewModes.includes(mode)) return settings;
        return {
            ...settings,
            [areaKey('redesign')]: mode !== 'off',
            [areaKey('layout')]: mode !== 'off',
            [areaKey('features')]: mode !== 'off',
            [mapLayoutKey]: mode === 'layout',
        };
    }

    function settingsFileRules() {
        // Entry n turns schema n + 1 into schema n + 2. Add an entry with each change of meaning and never remove one;
        // the schema number follows from the list.
        /** @type {Array<(settings: Record<string, unknown>) => Record<string, unknown>>} */
        const migrations = [
            // Schema 2 splits the view mode into the Redesign, Layout and Features areas and the map layout option.
            areasFromMode,
        ];
        return {
            format: 'lss-redesign-settings',
            schema: migrations.length + 1,
            migrations,
            limit: 256 * 1024,
            edition: editionHost.replace(/^www\./u, ''),
        };
    }

    /**
     * Every setting a file may carry, with its default, its check and whether this installer can store it.
     * @returns {Array<[string, unknown, (value: any) => boolean, boolean]>}
     */
    function transferableSettings() {
        const isBoolean = value => typeof value === 'boolean';
        return [
            [modeKey, 'layout', value => modes.includes(value), true],
            ...settingAreas.map(area => /** @type {[string, unknown, (value: any) => boolean, boolean]} */ (
                [areaKey(area), true, isBoolean, optionSettings])),
            [widthKey, 'standard', value => widths.includes(value), true],
            ...settingOptions.filter(option => option.available !== false).map(option =>
                /** @type {[string, unknown, (value: any) => boolean, boolean]} */ (option.choices
                    ? [option.key, option.choices[0], value => option.choices.includes(value), option.stored]
                    : [option.key, true, isBoolean, option.stored])),
            // The installer's own SimModus key, kept in step with the layout choice for its mission start.
            ...(layoutChoice ? [/** @type {[string, unknown, (value: any) => boolean, boolean]} */ (
                [missionLayoutKey, 'standard', value => missionLayouts.includes(value), true])] : []),
            [simTemplatesKey, [], validSimTemplates, missionLayoutSetting],
            [languageKey, 'auto', value => value === 'auto' || uiLanguages.includes(value), languageSetting],
            [firstResponderTypesKey, [], value => Array.isArray(value) && value.length <= 1024 &&
                value.every(id => Number.isSafeInteger(id) && id >= 0) && new Set(value).size === value.length,
            firstResponderSettings],
            [firstResponderModeKey, 'alarmNext', value => value === 'alarm' || value === 'alarmNext', firstResponderSettings],
            [firstResponderHotkeyKey, '', value => typeof value === 'string' && /^[a-z0-9]?$/u.test(value), firstResponderSettings],
        ];
    }

    function exportSettings() {
        const rules = settingsFileRules();
        /** @type {Record<string, unknown>} */
        const settings = {};
        for (const [key, fallback, valid, stored] of transferableSettings()) {
            if (!stored) continue;
            // The type list drops broken entries instead of the whole list, like the First Responder code does.
            // Areas and options without a stored choice export what is in effect, which may follow the view mode.
            const area = settingAreas.find(name => areaKey(name) === key);
            const option = settingOptions.find(entry => entry.key === key);
            const value = key === firstResponderTypesKey ? [...firstResponderVehicleTypes()].slice(0, 1024)
                : area ? areaOn(area) : option ? (option.choices ? optionChoice(option.id) : optionChecked(option.id)) : getSetting(key, fallback);
            settings[key] = valid(value) ? value : fallback;
        }
        return {
            format: rules.format,
            schema: rules.schema,
            edition: editionHost,
            layoutVersion: releaseVersion,
            exportedAt: new Date().toISOString(),
            settings,
        };
    }

    /**
     * Checks a parsed file and returns either an error name or the values to write.
     * @param {any} file
     */
    function readSettingsFile(file) {
        const rules = settingsFileRules();
        if (file === null || typeof file !== 'object' || file.format !== rules.format ||
            !Number.isSafeInteger(file.schema) || file.schema < 1 ||
            file.settings === null || typeof file.settings !== 'object' || Array.isArray(file.settings)) {
            return { error: 'invalid' };
        }
        if (file.schema > rules.schema) return { error: 'newer' };
        // A police address maps to www., a test or future host may have no www. at all.
        const fileEdition = typeof file.edition === 'string' ? file.edition.replace(/^www\./u, '') : '';
        if (fileEdition !== rules.edition) return { error: 'edition', edition: fileEdition.slice(0, 64) || '?' };
        let settings = { ...file.settings };
        for (const migrate of rules.migrations.slice(file.schema - 1)) settings = migrate(settings);
        // A schema 2 file from an installer without area storage carries only the view mode.
        settings = areasFromMode(settings);
        /** @type {Array<[string, unknown]>} */
        const values = [];
        let unsupported = 0;
        let covered = 0;
        // An installer without area storage keeps the areas in the view mode, so they need no report of their own.
        const inMode = key => !optionSettings && Object.hasOwn(settings, modeKey) &&
            (key === mapLayoutKey || settingAreas.some(area => areaKey(area) === key));
        for (const [key, , valid, stored] of transferableSettings()) {
            if (!Object.hasOwn(settings, key) || !valid(settings[key])) continue;
            if (stored) values.push([key, settings[key]]);
            else if (inMode(key)) covered++;
            else unsupported++;
        }
        const skipped = Object.keys(settings).length - values.length - unsupported - covered;
        return values.length ? { values, skipped, unsupported } : { error: 'empty' };
    }

    function createSettingsTransfer() {
        const { edition, limit } = settingsFileRules();
        const group = document.createElement('fieldset');
        group.className = 'lssw-setting-group lssw-settings-transfer';
        const legend = document.createElement('legend');
        const hint = document.createElement('p');
        hint.className = 'lssw-view-hint';
        const controls = document.createElement('div');
        controls.className = 'lssw-width-options lssw-transfer-options';
        const exportButton = document.createElement('button');
        exportButton.type = 'button';
        const importButton = document.createElement('button');
        importButton.type = 'button';
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json,.json';
        input.hidden = true;
        input.tabIndex = -1;
        controls.append(exportButton, importButton);
        const status = document.createElement('p');
        status.className = 'lssw-view-hint';
        status.setAttribute('role', 'status');
        // One follow-up action: apply a checked file, then reload so every window reads the restored values.
        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'lssw-transfer-next';
        next.hidden = true;
        group.append(legend, hint, controls, input, status, next);

        // The last result as message names with their values, so a language change can say it again.
        /** @type {Array<[string, Record<string, unknown>?]>} */
        let message = [];
        /** @type {Array<[string, unknown]> | null} */
        let pending = null;
        let appliedAt = 0;
        const format = (text, values = {}) => text.replace(/\{(\w+)\}/gu, (match, name) => String(values[name] ?? match));
        function render() {
            status.textContent = message.map(([text, values]) => format(strings.transfer[text], values)).join(' ');
            next.hidden = !pending && !appliedAt;
            next.textContent = pending ? strings.transfer.apply : strings.transfer.reload;
        }
        function report(...parts) {
            message = parts;
            render();
        }
        localize(() => {
            legend.textContent = strings.transfer.title;
            hint.textContent = format(strings.transfer.hint, { edition });
            exportButton.textContent = strings.transfer.export;
            importButton.textContent = strings.transfer.import;
            render();
        });

        // A finished import keeps its reload button until the page reloads.
        exportButton.addEventListener('click', () => {
            const text = `${JSON.stringify(exportSettings(), null, 2)}\n`;
            const link = document.createElement('a');
            link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
            link.download = `lss-redesign-${edition}-${new Date().toISOString().slice(0, 10)}.json`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            pending = null;
            report(['exported', { edition }]);
        });

        let reading = false;
        importButton.addEventListener('click', () => {
            if (!reading) input.click();
        });
        input.addEventListener('change', async () => {
            const [file] = input.files ?? [];
            if (!file || reading) return;
            reading = true;
            pending = null;
            let result;
            try {
                result = file.size > limit ? { error: 'invalid' } : readSettingsFile(JSON.parse(await file.text()));
            } catch {
                result = { error: 'invalid' };
            } finally {
                reading = false;
                input.value = '';
            }
            if (result.error) {
                report([result.error, { edition: result.edition }]);
                return;
            }
            pending = result.values;
            /** @type {Array<[string, Record<string, unknown>]>} */
            const parts = [['ready', { count: result.values.length, edition }]];
            if (result.skipped > 0) parts.push(['skipped', { count: result.skipped }]);
            if (result.unsupported > 0) parts.push(['installer', { count: result.unsupported }]);
            report(...parts);
        });

        next.addEventListener('click', () => {
            if (!pending) {
                // A double click on Apply must not reload the page before the player has read the result.
                if (performance.now() - appliedAt > 800) location.reload();
                return;
            }
            const values = pending;
            pending = null;
            appliedAt = performance.now();
            // The view follows at once, so it moves to the dock if the map layout ends.
            let saved = 0;
            const same = (key, value) => JSON.stringify(getSetting(key, null)) === JSON.stringify(value);
            for (const [key, value] of values) {
                setSetting(key, value);
                if (same(key, value)) saved++;
            }
            applyMode();
            /** @type {Array<[string, Record<string, unknown>]>} */
            const parts = [['imported', { count: saved }]];
            // An older installer can refuse a value this layout accepts.
            if (saved < values.length) parts.push(['installer', { count: values.length - saved }]);
            report(...parts);
            // Outside the sidebar the view lives in the dock; keep it open so the result stays readable.
            if (!workspace && !settings.view.open) settings.view.open = true;
            next.focus({ preventScroll: true });
        });
        return group;
    }
