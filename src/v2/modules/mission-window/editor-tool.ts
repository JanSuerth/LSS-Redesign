import { storeFor } from '../../core/storage.ts';
import { fit, resizeBox, type Box } from '../windows/geometry.ts';

// Shared across presets and separate from the position of the mission window.
const positionKey = 'mission.editorPosition';
const minimum = { width: 276, height: 224 };

export function floatTool(dialog: HTMLDialogElement, tool: HTMLElement, handle: HTMLElement, corner: HTMLElement, sim: boolean) {
    const doc = dialog.ownerDocument;
    const store = storeFor(doc.location.hostname);
    const saved = store.get(positionKey) as Partial<Box> | null;
    const area = () => ({ x: 0, y: 0, width: dialog.clientWidth, height: dialog.clientHeight });
    // The preview's dispatch row can wrap, depending on the language and available width.
    function initial() {
        const alarm = sim ? dialog.querySelector('[data-mwe-node="alert_btn"]') : null;
        const top = sim ? Math.max(96, Math.ceil(alarm?.getBoundingClientRect().bottom ?? 0) + 6) : 24;
        const height = Math.min(sim ? 400 : 524, dialog.clientHeight - top - (sim ? 108 : 0));
        return { width: 322, height, x: dialog.clientWidth - 338, y: top };
    }
    // Temporary viewport constraints must not overwrite the player's chosen rectangle.
    let preferred: Box | undefined;
    if (saved && [saved.width, saved.height, saved.x, saved.y].every(n => Number.isFinite(n))) {
        preferred = { x: saved.x!, y: saved.y!, width: saved.width!, height: saved.height! };
    }
    let box: Box;
    function place(next: Box) {
        box = fit(next, area(), minimum);
        Object.assign(tool.style, {
            left: box.x + 'px', top: box.y + 'px', width: box.width + 'px', height: box.height + 'px',
        });
    }
    function adjust(start: Box, dx: number, dy: number, resizing: boolean) {
        place(resizing ? resizeBox(start, 'se', dx, dy, area(), minimum)
            : { ...start, x: start.x + dx, y: start.y + dy });
        preferred = box;
    }
    for (const control of [handle, corner]) {
        control.onpointerdown = event => {
            if (event.button !== 0 || !event.isPrimary) return;
            const start = box;
            control.setPointerCapture(event.pointerId);
            control.onpointermove = move => {
                if (move.pointerId === event.pointerId) {
                    adjust(start, move.clientX - event.clientX, move.clientY - event.clientY, control === corner);
                }
            };
            control.onlostpointercapture = () => {
                control.onpointermove = null;
                if (preferred) store.set(positionKey, preferred);
            };
        };
        control.onkeydown = event => {
            const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
            const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
            if (!dx && !dy) return;
            event.preventDefault();
            adjust(box, dx * 12, dy * 12, control === corner);
            if (preferred) store.set(positionKey, preferred);
        };
    }
    const restore = () => place(preferred ?? initial());
    restore();
    const observer = new ResizeObserver(restore);
    observer.observe(dialog);
    return () => observer.disconnect();
}
