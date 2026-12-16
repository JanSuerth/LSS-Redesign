import { actionStyle } from './actions-style.ts';
import { previewSelectors } from './editor-dom.ts';
import { assignedCss } from './native-assigned.ts';
import { nativeCss } from './native-view.ts';
import { peopleStyle } from './people-style.ts';
import { missionWindowCss } from './styles.ts';

export function previewCss() {
    // Keep the game stylesheet's source order for the controls and panels. The
    // animation lives here as well, since the editor can open on the overview.
    return previewSelectors(`@scope (dialog.lssr-mw-editor) {
        ${missionWindowCss + nativeCss + assignedCss + peopleStyle + actionStyle}
    }`);
}
