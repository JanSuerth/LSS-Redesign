// Optional, player-invoked observer. No requests, storage, or game actions.
(() => {
    'use strict';
    let running = false;
    GM_registerMenuCommand('LSS-Redesign · Check this view', async () => {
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
            panel.setAttribute('aria-label', 'LSS-Redesign behavior report');
            panel.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2000;max-width:calc(100vw - 28px);width:440px;max-height:80vh;overflow:auto;padding:16px;border:1px solid #555;border-radius:8px;background:#fff;color:#111;font:14px/1.5 system-ui';
            const heading = document.createElement('h2');
            heading.textContent = 'View observations';
            const description = document.createElement('p');
            description.textContent = 'Read-only observations, not proof that gameplay works. Review means a manual check is needed; a completed countdown or a hidden map can be expected.';
            const output = document.createElement('textarea');
            output.readOnly = true;
            output.setAttribute('aria-label', 'Copyable behavior report');
            output.style.cssText = 'width:100%;height:240px;color:#111;background:#fff;font:12px/1.4 monospace';
            output.value = JSON.stringify(report, null, 2);
            const select = document.createElement('button');
            select.type = 'button';
            select.textContent = 'Select report to copy';
            select.addEventListener('click', () => { output.focus(); output.select(); });
            const close = document.createElement('button');
            close.type = 'button';
            close.textContent = 'Close';
            close.addEventListener('click', () => panel.remove());
            panel.append(heading, description, output, select, close);
            document.body.append(panel);
            close.focus();
        } finally {
            running = false;
        }
    });
})();
