// Kept in the installer so immutable older layouts cannot remove recovery access.
function lssRedesignVersionPicker({ language, getState, loadCatalog, apply }) {
    const translations = {
        de: {
            title: 'Layout-Version', auto: 'Automatisch – neueste Version', apply: 'Übernehmen und neu laden',
            close: 'Schließen', refresh: 'Versionsliste aktualisieren', loading: 'Versionsliste wird geladen …',
            offline: 'Online-Liste nicht verfügbar. Geprüfte gespeicherte Versionen bleiben auswählbar.',
            failed: 'Die gewählte Version konnte nicht geladen werden. Die mitgelieferte Version läuft.',
            active: 'Aktiv', selected: 'Gespeicherte Auswahl', bundled: 'Mitgeliefert', pending: 'Wird beim nächsten Laden angewendet.',
            hint: 'Die Auswahl gilt für diese Spieladresse. Ältere Versionen bleiben fest ausgewählt; Installer-Updates laufen weiter.',
            error: 'Die Auswahl konnte nicht übernommen werden.', invalid: 'Ungültige Auswahl',
        },
        en: {
            title: 'Layout version', auto: 'Automatic – latest version', apply: 'Apply and reload',
            close: 'Close', refresh: 'Refresh version list', loading: 'Loading version list …',
            offline: 'Online list unavailable. Verified saved versions remain available.',
            failed: 'The selected version could not load. The bundled version is running.',
            active: 'Active', selected: 'Saved selection', bundled: 'Bundled', pending: 'Applies on the next page load.',
            hint: 'Selection applies to this game address. Older versions stay pinned; installer updates continue.',
            error: 'Could not apply the selection.', invalid: 'Invalid selection',
        },
        nl: {
            title: 'Lay-outversie', auto: 'Automatisch – nieuwste versie', apply: 'Toepassen en herladen',
            close: 'Sluiten', refresh: 'Versielijst vernieuwen', loading: 'Versielijst laden …',
            offline: 'Online lijst niet beschikbaar. Gecontroleerde opgeslagen versies blijven beschikbaar.',
            failed: 'De gekozen versie kon niet laden. De meegeleverde versie is actief.',
            active: 'Actief', selected: 'Opgeslagen keuze', bundled: 'Meegeleverd', pending: 'Wordt bij de volgende paginalading toegepast.',
            hint: 'De keuze geldt voor dit speladres. Oudere versies blijven vastgezet; installerupdates gaan door.',
            error: 'De keuze kon niet worden toegepast.', invalid: 'Ongeldige keuze',
        },
    };
    let text = translations[language];
    GM_addStyle(`
        #lssw-version-picker { margin: 6px 4px; padding: 8px; border: 1px solid currentColor; border-radius: 6px; font: 12px/1.5 system-ui; }
        #lssw-version-picker label { display: block; font-weight: 600; }
        #lssw-version-picker select { display: block; width: 100%; max-width: 100%; margin: 5px 0; padding: 5px; background: var(--lssw-surface, #fff); color: var(--lssw-text, #18181b); }
        #lssw-version-picker p { margin: 6px 0; overflow-wrap: anywhere; }
        #lssw-version-picker button { display: block; width: 100%; margin-top: 5px; padding: 7px; cursor: pointer; }
        #lssw-version-picker :focus-visible { outline: 2px solid #2563a6; outline-offset: 2px; }
        #lssw-version-dialog { width: min(440px, calc(100vw - 28px)); max-height: 85vh; overflow: auto; border: 1px solid #777; border-radius: 8px; color: #18181b; background: #fff; }
        #lssw-version-dialog::backdrop { background: #0006; }
        body.dark:not(.bright) #lssw-version-dialog { --lssw-surface: #242c37; --lssw-text: #e9edf3; background: var(--lssw-surface); color: var(--lssw-text); color-scheme: dark; }
    `);
    const section = document.createElement('section');
    section.id = 'lssw-version-picker';
    const label = document.createElement('label');
    label.htmlFor = 'lssw-version-select';
    const select = document.createElement('select');
    select.id = label.htmlFor;
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    const warning = document.createElement('p');
    const hint = document.createElement('p');
    const save = document.createElement('button');
    save.type = 'button';
    const reloadList = document.createElement('button');
    reloadList.type = 'button';
    section.append(label, select, status, warning, hint, save, reloadList);
    const dialog = document.createElement('dialog');
    dialog.id = 'lssw-version-dialog';
    const close = document.createElement('button');
    close.type = 'button';
    close.addEventListener('click', () => dialog.close());
    dialog.append(section, close);
    document.body.append(dialog);
    let releases = [];
    let fetching = false;
    let catalogRequested = false;
    let applying = false;
    let dirty = false;
    // A key of the translations, so the message follows a language change.
    let listMessage = '';
    let previousFocus;
    let placement;
    const initialSelection = getState().selected;

    function refresh() {
        const state = getState();
        const chosen = dirty ? select.value : state.selected;
        const automatic = new Option(text.auto, 'auto');
        select.replaceChildren(automatic, ...releases.map(release => new Option(release.version, release.version)));
        if (chosen !== 'auto' && !releases.some(release => release.version === chosen)) {
            const missing = new Option(chosen === 'invalid' ? text.invalid : chosen, chosen);
            missing.disabled = true;
            select.append(missing);
        }
        select.value = chosen;
        const selection = state.selected === 'auto' ? text.auto : state.selected === 'invalid' ? text.invalid : state.selected;
        const source = state.activeSource === 'pages' ? 'GitHub Pages' : text.bundled;
        status.textContent = `${text.selected}: ${selection}. ${text.active}: ${state.activeVersion ?? '…'} (${source}).`;
        if (state.selected !== initialSelection) status.textContent += ` ${text.pending}`;
        warning.textContent = state.loadFailed ? text.failed : listMessage && text[listMessage];
        save.disabled = applying || select.value !== 'auto' && !releases.some(release => release.version === select.value);
        reloadList.disabled = fetching || applying;
    }
    async function updateList() {
        if (fetching) return;
        fetching = true;
        catalogRequested = true;
        listMessage = 'loading';
        refresh();
        try {
            const result = await loadCatalog();
            releases = result.releases;
            listMessage = result.offline ? 'offline' : '';
        } catch { listMessage = 'offline'; }
        finally { fetching = false; refresh(); }
    }
    select.addEventListener('change', () => { dirty = true; refresh(); });
    save.addEventListener('click', async () => {
        if (applying) return;
        const release = select.value === 'auto' ? null : releases.find(item => item.version === select.value);
        if (release === undefined) return;
        applying = true;
        refresh();
        try { await apply(release); }
        catch { applying = false; listMessage = 'error'; refresh(); }
    });
    reloadList.addEventListener('click', updateList);
    function loadListOnFirstOpen() {
        if (!catalogRequested) updateList();
    }
    function onViewToggle(event) {
        if (event.currentTarget.open) loadListOnFirstOpen();
    }
    function attach() {
        const target = document.querySelector('.lssw-choices');
        if (!dialog.open && target) {
            if (section.parentElement !== target) target.append(section);
            placement?.disconnect();
            const view = /** @type {HTMLDetailsElement | null} */ (target.closest('details.lssw-view'));
            view?.addEventListener('toggle', onViewToggle);
            if (view?.open) loadListOnFirstOpen();
        }
    }
    dialog.addEventListener('close', () => { attach(); previousFocus?.focus?.({ preventScroll: true }); });
    function openDialog() {
        previousFocus = document.activeElement;
        dialog.prepend(section);
        if (!dialog.open) dialog.showModal();
        select.focus();
        loadListOnFirstOpen();
    }
    let commandId;
    if (!document.getElementById('missionH1')) {
        placement = new MutationObserver(attach);
        placement.observe(document.body, { childList: true, subtree: true });
    }
    // The picker sits in the layout's view menu, so it follows a language change there without a reload.
    function setLanguage(code) {
        text = translations[Object.hasOwn(translations, code) ? code : 'en'];
        section.lang = dialog.lang = Object.hasOwn(translations, code) ? code : 'en';
        label.textContent = text.title;
        hint.textContent = text.hint;
        save.textContent = text.apply;
        reloadList.textContent = text.refresh;
        dialog.setAttribute('aria-label', text.title);
        close.textContent = text.close;
        // With an id, Tampermonkey updates the existing entry in place.
        const name = `LSS-Redesign · ${text.title}`;
        commandId = commandId === undefined ? GM_registerMenuCommand(name, openDialog) : GM_registerMenuCommand(name, openDialog, { id: commandId });
        refresh();
    }
    attach();
    setLanguage(language);
    return { refresh, setLanguage };
}
