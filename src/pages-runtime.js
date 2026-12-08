// Dieses Ende wird mit dem Layout zu einer einzigen Browser-Moduldatei gebaut.
(() => {
    const target = document.getElementById('lss-redesign-pages-runtime');
    if (!target?.dataset.lsswConfig) return;
    const config = JSON.parse(target.dataset.lsswConfig);

    function call(...args) {
        delete target.dataset.lsswReply;
        target.dispatchEvent(new CustomEvent('lssw-pages-request', { detail: JSON.stringify(args) }));
        const reply = target.dataset.lsswReply;
        delete target.dataset.lsswReply;
        return reply ? JSON.parse(reply) : undefined;
    }

    function addStyle(css) {
        const style = document.createElement('style');
        style.textContent = css;
        document.head.append(style);
        return style;
    }

    const styleProbe = addStyle('.lssw-pages-style-probe {}');
    const stylesAllowed = Boolean(styleProbe.sheet);
    styleProbe.remove();
    if (!stylesAllowed || call('activate') !== true) return;

    const listeners = new Map();
    const menu = new Map();
    target.addEventListener('lssw-pages-change', event => {
        for (const listener of listeners.get(/** @type {CustomEvent} */ (event).detail) ?? []) listener();
    });
    target.addEventListener('lssw-pages-menu', event => menu.get(/** @type {CustomEvent} */ (event).detail)?.());

    let updateRequestId = 0;
    lssRedesignStart(config.installerVersion, {
        packageVersion: config.packageVersion,
        url: config.updateUrl,
        onLayoutRelease(listener) {
            target.addEventListener('lssw-pages-layout-release', event => listener(/** @type {CustomEvent} */ (event).detail));
            call('watch-layout-release');
        },
        request(details) {
            const id = ++updateRequestId;
            function listener(event) {
                const result = JSON.parse(event.detail);
                if (result.id !== id) return;
                abort();
                if (result.response) details.onload(result.response);
                else details.onerror();
            }
            function abort() {
                target.removeEventListener('lssw-pages-update', listener);
            }
            target.addEventListener('lssw-pages-update', listener);
            if (call('check-update', id, details.checkLayout === true) !== true) {
                abort();
                details.onerror();
            }
            return { abort };
        },
    }, {
        addStyle,
        featureSettings: config.featureSettings === true,
        languageSetting: config.languageSetting === true,
        firstResponderSettings: config.firstResponderSettings === true,
        optionSettings: config.optionSettings === true,
        missionLayoutSetting: config.missionLayoutSetting === true,
        getValue: (key, fallback) => call('get', key) ?? fallback,
        setValue: (key, value) => call('set', key, value),
        addValueChangeListener(key, listener) {
            if (!listeners.has(key)) listeners.set(key, []);
            listeners.get(key).push(listener);
            call('watch', key);
        },
        // The installer names the command and updates its label on a language change.
        registerMenuCommand(label, listener, mode) {
            const known = menu.has(mode);
            menu.set(mode, listener);
            if (!known) call('menu', mode);
        },
        getMap: () => window.map,
    });
})();
