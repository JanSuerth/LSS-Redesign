import { timerSeconds } from './native-view.ts';
import type { Text } from './types.ts';

/** Keep the actual timers addressable by game code. Never run a second countdown. */
export function missionClock(doc: Document, t: Text) {
    const progress = doc.getElementById('mission_progress_info');
    if (!progress) return;
    const remaining = doc.querySelector<HTMLElement>('[id^="mission_countdown_"]:not([id*="start"])');
    if (remaining) progress.append(remaining);
    const start = doc.querySelector<HTMLElement>('[id^="mission_countdown_start_in"]');
    if (!start) return;
    const clock = doc.createElement('time');
    const planned = Object.assign(doc.createElement('span'), { className: 'mw-planned' });
    const label = start.previousSibling;
    planned.append(clock, ' · ');
    if (label?.nodeType === Node.TEXT_NODE && label.textContent?.trim()) planned.append(label);
    else planned.append(t('starts') + ' ');
    const duration = [...doc.getElementById('col_left')?.childNodes ?? []].find(node =>
        node.nodeType === Node.TEXT_NODE && /^\s*(?:Dauer|Duur|Duration)\s*:/iu.test(node.textContent ?? ''));
    planned.append(start);
    const length = doc.createElement('span');
    if (duration) {
        if (duration.nextSibling?.nodeName === 'BR') duration.nextSibling.remove();
        length.className = 'mw-duration';
        length.append(duration);
        planned.append(' · ', length);
    }
    progress.append(planned);
    let at = 0;
    const update = () => {
        const seconds = timerSeconds(planned.querySelector('[id^="mission_countdown_start_in"]'));
        const waiting = seconds !== undefined && seconds > 0;
        if (duration && waiting !== planned.contains(length)) {
            if (waiting) planned.append(length);
            else progress.append(length);
        }
        if (planned.hidden === waiting) planned.hidden = !waiting;
        progress.classList.toggle('mw-waiting', waiting);
        if (!waiting) return;
        const estimate = Date.now() + seconds * 1000;
        if (!Number.isFinite(estimate) || estimate > 8.64e15 || Math.abs(estimate - at) < 2000) return;
        at = estimate;
        const date = new Date(at);
        clock.dateTime = date.toISOString();
        clock.textContent = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    };
    update();
    new MutationObserver(records => {
        if (records.some(({ target }) => target === planned || target !== clock && !clock.contains(target))) update();
    }).observe(planned, { childList: true, subtree: true, characterData: true,
        attributeFilter: ['hidden', 'style', 'class'] });
}
