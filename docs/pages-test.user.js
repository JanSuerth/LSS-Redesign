// ==UserScript==
// @name         LSS-Redesign – Pages-Test
// @namespace    lss-redesign-pages-test
// @version      0.2.0
// @description  Checks GitHub Pages module loading in the overview and mission windows.
// @match        https://www.operacni-stredisko.cz/*
// @match        https://policie.operacni-stredisko.cz/*
// @match        https://www.alarmcentral-spil.dk/*
// @match        https://politi.alarmcentral-spil.dk/*
// @match        https://www.leitstellenspiel.de/*
// @match        https://polizei.leitstellenspiel.de/*
// @match        https://www.missionchief-australia.com/*
// @match        https://police.missionchief-australia.com/*
// @match        https://www.missionchief.co.uk/*
// @match        https://police.missionchief.co.uk/*
// @match        https://www.missionchief.com/*
// @match        https://police.missionchief.com/*
// @match        https://www.centro-de-mando.es/*
// @match        https://www.centro-de-mando-americas.com/*
// @match        https://www.hatakeskuspeli.com/*
// @match        https://poliisi.hatakeskuspeli.com/*
// @match        https://www.operateur112.fr/*
// @match        https://police.operateur112.fr/*
// @match        https://www.operatore112.it/*
// @match        https://polizia.operatore112.it/*
// @match        https://www.missionchief-japan.com/*
// @match        https://www.missionchief-korea.com/*
// @match        https://www.nodsentralspillet.com/*
// @match        https://politiet.nodsentralspillet.com/*
// @match        https://www.meldkamerspel.com/*
// @match        https://politie.meldkamerspel.com/*
// @match        https://www.operatorratunkowy.pl/*
// @match        https://policja.operatorratunkowy.pl/*
// @match        https://www.operador193.com/*
// @match        https://www.jogo-operador112.com/*
// @match        https://policia.jogo-operador112.com/*
// @match        https://www.jocdispecerat112.com/*
// @match        https://www.dispetcher-112.com/*
// @match        https://www.dispecerske-centrum.com/*
// @match        https://www.larmcentralen-spelet.se/*
// @match        https://polis.larmcentralen-spelet.se/*
// @match        https://www.112-merkez.com/*
// @match        https://www.dyspetcher101-game.com/*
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
    const label = mission ? 'Mission window' : 'Overview';
    const result = document.createElement('p');
    result.setAttribute('role', 'status');
    result.style.margin = '0 0 6px';
    result.textContent = `Pages-Test · ${label} · Loading …`;
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Close';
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
            finish('Content Security Policy blocked the module');
        }
    }

    const timeout = setTimeout(() => finish('Timed out'), 6000);
    document.addEventListener('securitypolicyviolation', showCspFailure);
    module.addEventListener('load', () => finish('Module loaded'), { once: true });
    module.addEventListener('error', () => finish('Module request failed'), { once: true });
    document.head.append(module);
})();
