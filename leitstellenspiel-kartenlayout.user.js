// ==UserScript==
// @name         Leitstellenspiel – Kartenlayout
// @name:en      MissionChief – Map layout
// @name:nl      Meldkamerspel – Kaartindeling
// @namespace    lss-kartenlayout
// @version      1.4.1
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
// @grant        unsafeWindow
// @updateURL    https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @downloadURL  https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @require      https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/fa1ca8d372f21e3b5ea97e322c352bfe5dcc94cb/src/kartenlayout.js#sha256=36ec3d630442ef29b1814786fd0ae2691f6074483f8e1088f233a798badbce05
// ==/UserScript==

// Tampermonkey führt den geprüften Funktionscode aus @require aus.
