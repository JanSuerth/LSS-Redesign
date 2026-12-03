// ==UserScript==
// @name         Leitstellenspiel – Kartenlayout
// @name:en      MissionChief – Map layout
// @name:nl      Meldkamerspel – Kaartindeling
// @namespace    lss-kartenlayout
// @version      1.7.4
// @description  LSS-Redesign für Leitstellenspiel. Karte und wechselbare Seitenleiste mit Einsätzen, Gebäuden, Chat und Funk.
// @description:en LSS-Redesign. A map and tabbed sidebar for missions, buildings, chat and radio.
// @description:nl LSS-Redesign. Kaart met tabbladen voor inzetten, gebouwen, chat en radio.
// @match        https://www.leitstellenspiel.de/*
// @match        https://www.missionchief.com/*
// @match        https://www.missionchief.co.uk/*
// @match        https://www.missionchief-australia.com/*
// @match        https://www.meldkamerspel.com/*
// @run-at       document-idle
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      raw.githubusercontent.com
// @updateURL    https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @downloadURL  https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @require      https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/890e8aed61a31e513f135464e40cf9ebc47d23b7/src/kartenlayout.js#sha256=09495b42e83b02f831e7781c41bcaa442b299a92ab4c8978defaf29c30e1ba73
// ==/UserScript==

// Tampermonkey lädt und prüft das Layout über @require.
lssRedesignStart('1.7.2', typeof GM_xmlhttpRequest === 'function' ? {
    packageVersion: '1.7.4',
    url: 'https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js',
    request: GM_xmlhttpRequest,
} : null);
