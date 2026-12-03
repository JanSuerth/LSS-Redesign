// ==UserScript==
// @name         LSS-Redesign – Pages-Test
// @namespace    lss-redesign-pages-test
// @version      0.1.0
// @description  Prüft den Abruf eines GitHub-Pages-Moduls in der Spielübersicht und im Einsatzfenster.
// @match        https://www.leitstellenspiel.de/*
// @match        https://www.missionchief.com/*
// @match        https://www.missionchief.co.uk/*
// @match        https://www.missionchief-australia.com/*
// @match        https://www.meldkamerspel.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
    'use strict';

    const mission = /^\/missions\/\d+\/?$/.test(location.pathname) && document.getElementById('missionH1');
    const overview = window === window.top && location.pathname === '/' &&
        !new URLSearchParams(location.search).has('mapview') && document.querySelector('#map_outer #map');
    if (!mission && !overview) return;
    if (window !== window.top) {
        try {
            if (window.top.location.origin !== location.origin) return;
        } catch {
            return;
        }
    }

    const panel = document.createElement('aside');
    panel.id = 'lss-redesign-pages-probe';
    panel.style.cssText = 'position:fixed;right:14px;bottom:115px;z-index:1065;max-width:calc(100vw - 28px);' +
        'padding:10px 12px;border:1px solid #536274;border-radius:8px;color:#182030;background:#fff;font:14px/1.5 system-ui,sans-serif';
    const label = mission ? 'Einsatzfenster' : 'Spielübersicht';
    const result = document.createElement('p');
    result.setAttribute('role', 'status');
    result.style.margin = '0 0 6px';
    result.textContent = `Pages-Test · ${label} · Lädt …`;
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Schließen';
    close.addEventListener('click', () => panel.remove());
    panel.append(result, close);
    document.body.append(panel);

    const url = 'https://jansuerth.github.io/LSS-Redesign/module-probe.js';
    const module = document.createElement('script');
    module.type = 'module';
    module.crossOrigin = 'anonymous';
    module.referrerPolicy = 'no-referrer';
    module.integrity = 'sha256-AdyPrAQkUEMtUFrb+Gjzm03Ni8L6WRqt74INysnIik4=';
    module.src = url;
    const started = performance.now();
    let finished = false;

    function finish(status) {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        document.removeEventListener('securitypolicyviolation', showCspFailure);
        module.remove();
        result.textContent = `Pages-Test · ${label} · ${status} · ${Math.round(performance.now() - started)} ms`;
    }

    function showCspFailure(event) {
        if (event.effectiveDirective.startsWith('script-src') &&
            (event.blockedURI === url || event.blockedURI === new URL(url).origin)) {
            finish('Sicherheitsrichtlinie blockiert das Modul');
        }
    }

    const timeout = setTimeout(() => finish('Zeitüberschreitung'), 6000);
    document.addEventListener('securitypolicyviolation', showCspFailure);
    module.addEventListener('load', () => finish('Modul geladen'), { once: true });
    module.addEventListener('error', () => finish('Modulabruf fehlgeschlagen'), { once: true });
    document.head.append(module);
})();
