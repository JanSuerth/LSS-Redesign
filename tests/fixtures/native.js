// Native behavior simulation. This file never contacts a game service.
(async () => {
    await window.__gmReady;
    const query = new URLSearchParams(location.search);
    const language = query.get('lang') ?? 'en';
    document.documentElement.lang = language;
    const theme = query.get('theme') ?? 'light';
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    function applyTheme() {
        document.body.classList.toggle('dark', theme === 'dark' || theme === 'auto' && scheme.matches);
        document.body.classList.toggle('bright', theme === 'light' || theme === 'auto' && !scheme.matches);
    }
    applyTheme();
    scheme.addEventListener('change', applyTheme);
    window.__nativeActions = 0;
    document.querySelector('main').addEventListener('click', event => {
        if (event.target.closest('[data-native-action]')) window.__nativeActions++;
    });
    window.__mapResizes = 0;
    window.map = { getContainer: () => document.getElementById('map'), invalidateSize: () => window.__mapResizes++ };
    const left = document.getElementById('col_left');
    if (left) {
        const words = language === 'de'
            ? ['Beginn in', 'Dauer', 'Verdienst', 'Benötigte Fahrzeuge']
            : ['Starts in', 'Duration', 'Reward', 'Required vehicles'];
        const countdown = document.createElement('span');
        countdown.id = 'mission_countdown_start_in_sample';
        countdown.textContent = '120';
        window.__nativeCountdown = countdown;
        left.append(`${words[0]}: `, countdown, document.createElement('br'));
        for (const text of [`${words[1]}: 30 minutes`, `${words[2]}: 1,000 credits`, `${words[3]}: 2`]) {
            left.append(text, document.createElement('br'));
        }
        const button = document.createElement('button');
        button.textContent = 'Native dispatch rules';
        button.className = 'btn btn-default';
        button.dataset.nativeAction = '';
        left.append(button);
        // Deliberately look up the live node on each tick, as a native countdown can do.
        window.__countdownTimer = setInterval(() => {
            const node = document.getElementById(countdown.id);
            node.textContent = String(Number(node.textContent) - 1);
        }, 250);
        if (query.has('sticky')) {
            const header = document.querySelector('.mission_header_info');
            const spacer = document.createElement('div');
            spacer.id = 'fixture-ecw-sticky_header-heightdiv';
            header.after(spacer);
            header.classList.add('fixture-sticky');
            window.__stickyResizes = 0;
            header.addEventListener('resize', () => {
                window.__stickyResizes++;
                spacer.style.height = `${header.getBoundingClientRect().height}px`;
            });
        }
    }
    const source = document.createElement('script');
    source.src = '/layout.js';
    source.onload = () => {
        if (window.__testInstaller) {
            const installer = document.createElement('script');
            installer.src = '/installer.js';
            document.head.append(installer);
        } else {
            window.lssRedesignStart('fixture');
        }
    };
    document.head.append(source);
})();
