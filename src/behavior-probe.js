// Optional, player-invoked observer. No requests, storage, or game actions.
(() => {
    'use strict';
    const de = (navigator.language || document.documentElement.lang).toLowerCase().startsWith('de');
    const words = (german, english) => de ? german : english;
    const labels = {
        'supported-view': words('Unterstützte Spielansicht', 'Supported game view'),
        'horizontal-overflow': words('Ansicht passt in die Fensterbreite', 'View fits window width'),
        'map-has-size': words('Kartenfläche vorhanden', 'Map area present'),
        'one-selected-sidebar-tab': words('Eine Seitenleiste ausgewählt', 'One sidebar tab selected'),
        'one-visible-sidebar-panel': words('Eine Seitenleiste eingeblendet', 'One sidebar panel visible'),
        'native-controls-present': words('Bereich für Spielknöpfe vorhanden', 'Game controls area present'),
        'countdown-node-retained': words('Countdown bleibt auf der Seite', 'Countdown remains on page'),
        'countdown-changing': words('Countdown zählt weiter', 'Countdown keeps changing'),
        'sticky-header-spacer': words('Abstand unter feststehender Kopfzeile', 'Space below fixed header'),
    };
    const hints = {
        'supported-view': words('Öffne die Spielübersicht oder einen Einsatz und prüfe erneut.', 'Open the overview or a mission and check again.'),
        'horizontal-overflow': words('Prüfe, ob rechts Inhalte abgeschnitten sind oder du seitlich scrollen musst.', 'Check for clipped content or horizontal scrolling.'),
        'map-has-size': words('Hole eine ausgelagerte Karte zurück und prüfe Verschieben und Zoomen.', 'Restore a popped-out map and check panning and zooming.'),
        'one-selected-sidebar-tab': words('Wechsle zwischen Einsätzen und Gebäuden. Ist die Auswahl eindeutig?', 'Switch between missions and buildings. Is the selection clear?'),
        'one-visible-sidebar-panel': words('Wechsle die Seitenleiste. Werden die passenden Inhalte angezeigt?', 'Switch sidebar tabs. Does the matching content appear?'),
        'native-controls-present': words('Prüfe selbst, ob die gewohnten Spielknöpfe sichtbar und bedienbar sind.', 'Check that the usual game controls are visible and usable.'),
        'countdown-node-retained': words('Warte, bis der Einsatz fertig geladen ist, und prüfe erneut.', 'Wait for the mission to finish loading and check again.'),
        'countdown-changing': words('Ein abgelaufener Countdown ist normal. Prüfe bei einem noch laufenden Countdown erneut.', 'A finished countdown is normal. Check again with a countdown that is still running.'),
        'sticky-header-spacer': words('Scrolle im Einsatz mit LSSM v4. Die Kopfzeile darf keine Inhalte verdecken.', 'Scroll the mission with LSSM v4. The header should not cover content.'),
    };
    const statuses = {
        pass: words('In Ordnung', 'OK'),
        review: words('Bitte selbst prüfen', 'Please check manually'),
        'not-applicable': words('Hier nicht relevant', 'Not applicable here'),
    };
    let running = false;
    GM_registerMenuCommand(words('LSS-Redesign · Diese Ansicht prüfen', 'LSS-Redesign · Check this view'), async () => {
        if (running) return;
        running = true;
        try {
            document.getElementById('lssw-behavior-report')?.remove();
            const body = document.body;
            const mission = Boolean(document.getElementById('missionH1'));
            const overview = Boolean(document.querySelector('#map_outer #map'));
            const styled = body.classList.contains(mission ? 'lssw-mission' : 'lssw-tone');
            const checks = [];
            const add = (name, status) => checks.push({ name, status });
            add('supported-view', mission || overview ? 'pass' : 'not-applicable');
            add('horizontal-overflow', document.documentElement.scrollWidth <= innerWidth + 1 ? 'pass' : 'review');
            if (overview) {
                const map = document.getElementById('map');
                const rect = map.getBoundingClientRect();
                add('map-has-size', rect.width > 0 && rect.height > 0 ? 'pass' : 'review');
                const tabs = [...document.querySelectorAll('.lssw-tab')];
                if (tabs.length) {
                    add('one-selected-sidebar-tab', tabs.filter(tab => tab.getAttribute('aria-selected') === 'true').length === 1 ? 'pass' : 'review');
                    add('one-visible-sidebar-panel', [...document.querySelectorAll('.lssw-pane')].filter(pane => !pane.hidden).length === 1 ? 'pass' : 'review');
                }
            }
            if (mission) {
                add('native-controls-present', document.querySelector('#mission-form, #container_navbar_alarm') ? 'pass' : 'review');
                const countdown = document.querySelector('[id^="mission_countdown_start_in"]');
                if (countdown) {
                    const before = countdown.textContent;
                    await new Promise(resolve => setTimeout(resolve, 1500));
                    add('countdown-node-retained', countdown.isConnected ? 'pass' : 'review');
                    add('countdown-changing', countdown.isConnected && countdown.textContent !== before ? 'pass' : 'review');
                } else add('countdown-changing', 'not-applicable');
                const header = document.querySelector('.mission_header_info');
                const spacer = header?.nextElementSibling;
                if (spacer?.id.endsWith('ecw-sticky_header-heightdiv')) {
                    add('sticky-header-spacer', Math.abs(header.getBoundingClientRect().height - spacer.getBoundingClientRect().height) <= 2 ? 'pass' : 'review');
                }
            }
            const runtime = document.documentElement.dataset.lsswRuntime;
            const report = {
                schema: 1,
                hostname: location.hostname,
                view: mission ? 'mission' : overview ? 'overview' : 'other',
                framed: window !== window.top,
                viewport: innerWidth < 768 ? 'narrow' : innerWidth < 1080 ? 'medium' : 'wide',
                theme: body.classList.contains('dark') && !body.classList.contains('bright') ? 'dark' : 'light',
                runtime: ['pages', 'bundled'].includes(runtime) ? runtime : 'unknown-or-local',
                styled,
                checks,
                manualChecks: ['Native control behavior', 'Map interaction', 'Theme and text readability', 'LSSM v4 compatibility'],
            };
            const panel = document.createElement('aside');
            panel.id = 'lssw-behavior-report';
            panel.setAttribute('aria-label', words('LSS-Redesign Prüfbericht', 'LSS-Redesign behavior report'));
            panel.lang = de ? 'de' : 'en';
            panel.style.cssText = 'box-sizing:border-box;position:fixed;right:14px;bottom:14px;z-index:2000;max-width:calc(100vw - 28px);width:440px;max-height:80vh;overflow:auto;padding:16px;border:1px solid #555;border-radius:8px;background:#fff;color:#111;font:14px/1.5 system-ui';
            const heading = document.createElement('h2');
            heading.textContent = words('Prüfung dieser Ansicht', 'View observations');
            const description = document.createElement('p');
            description.textContent = words(
                'Der Helfer beobachtet nur. Er klickt keine Spielknöpfe und überträgt keine Daten. Auch bei „In Ordnung“ musst du Bedienung und Lesbarkeit selbst prüfen.',
                'This helper only observes. It clicks no game controls and uploads no data. Even with OK results, check usability and readability yourself.');
            const results = document.createElement('ul');
            for (const check of checks) {
                const item = document.createElement('li');
                const title = document.createElement('strong');
                title.textContent = `${labels[check.name]}: ${statuses[check.status]}`;
                item.append(title);
                if (check.status === 'review' || check.name === 'supported-view' && check.status === 'not-applicable') {
                    const hint = document.createElement('p');
                    hint.textContent = hints[check.name];
                    item.append(hint);
                }
                results.append(item);
            }
            const next = document.createElement('p');
            next.textContent = words(
                'Als Nächstes: Prüfe die Spielknöpfe bewusst selbst, verschiebe und zoome die Karte und achte auf lesbare Texte. Falls LSSM v4 aktiv ist, prüfe auch die feststehende Einsatz-Kopfzeile. Notiere Auffälligkeiten in der Spieltest-Abhakliste.',
                'Next: deliberately check the game controls yourself, pan and zoom the map, and check text readability. With LSSM v4 enabled, also check the fixed mission header. Record any problems in the playtest checklist.');
            const details = document.createElement('details');
            const summary = document.createElement('summary');
            summary.textContent = words('Bericht zum Weitergeben', 'Report to share');
            const output = document.createElement('textarea');
            output.readOnly = true;
            output.setAttribute('aria-label', words('Prüfbericht zum Kopieren', 'Copyable behavior report'));
            output.style.cssText = 'box-sizing:border-box;width:100%;height:240px;color:#111;background:#fff;font:12px/1.4 monospace';
            output.value = JSON.stringify(report, null, 2);
            const select = document.createElement('button');
            select.type = 'button';
            select.textContent = words('Bericht zum Kopieren markieren', 'Select report to copy');
            select.addEventListener('click', () => { output.focus(); output.select(); });
            const close = document.createElement('button');
            close.type = 'button';
            close.textContent = words('Schließen', 'Close');
            close.addEventListener('click', () => panel.remove());
            details.append(summary, output, select);
            panel.append(heading, description, results, next, details, close);
            document.body.append(panel);
            close.focus();
        } finally {
            running = false;
        }
    });
})();
