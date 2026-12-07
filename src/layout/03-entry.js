    const inFrame = window.top !== window.self;
    if (/^\/missions\/\d+\/?$/.test(location.pathname)) {
        if (inFrame) {
            try {
                if (window.top.location.origin !== location.origin) return;
            } catch {
                return;
            }
        }
        styleMissionWindow();
        return;
    }
    if (/^\/(?:(?:buildings|vehicles)\/\d+|tasks\/index|aaos|settings\/index|verband(?:\/(?:news|mitglieder|kasse|gebauede|bereitstellungsraume))?|alliance_threads|alliance_messages|schoolings)\/?$/.test(location.pathname)) {
        if (inFrame) {
            try {
                if (window.top.location.origin !== location.origin) return;
            } catch {
                return;
            }
        }
        styleGameWindow();
        return;
    }
    if (inFrame || location.pathname !== '/' || new URLSearchParams(location.search).has('mapview')) return;

    const mapOuter = document.getElementById('map_outer');
    const mapElement = document.getElementById('map');
    if (!mapOuter?.contains(mapElement)) return;

