export const panels = ['info', 'situation', 'help', 'requirements', 'missing', 'aao', 'vehicles', 'assigned', 'selection', 'patients', 'care', 'prisoners', 'log', 'actions', 'shortcuts', 'dispatch'] as const;
export type Panel = typeof panels[number];
export type Item = { kind: 'panel'; panel: Panel; view?: string; hidden?: string[]; order?: string[]; collapsed?: string[];
    simMode?: boolean;
    clearMode?: 'now'|'confirm'|'undo';
    suggestMode?: 'add'|'preview';
    status?: 'native'|'square';
    forecast?: boolean;
    estimate?: boolean;
    templateMode?: "select" | "menu" | "shortcuts";
    replyAbove?: boolean;
    templatesBelow?: boolean;
    hideTemplates?: boolean;
    disabledOptions?: string[];
    columns?: string[];
    hiddenColumns?: string[];
    quick?: string[];
    quickPosition?: 'off' | 'header' | 'footer' | 'panel';
    aaoColumns?: number;
    aaoExpanded?: boolean;
    groupAAO?: boolean;
    scheduledForecast?: boolean;
    groupByType?: boolean;
    frMode?: 'separate' | 'split' | 'primary' | 'share';
    buttonStyle?: 'icons' | 'labels' | 'mixed' | 'text' | 'both';
    styles?: Record<string, 'icons' | 'text' | 'both'>;
    group?: 'requests' | 'scene' | 'driving';
    requestAutoOpen?: boolean;
    assignedColumns?: string[];
    assignedHidden?: string[];
    confirmRecall?: boolean;
    patientGroup?: 'single' | 'group' | 'auto';
    groupThreshold?: number;
    patientSummary?: 'always' | 'auto' | 'never';
    summaryThreshold?: number;
    patientSearch?: 'visible' | 'toggle' | 'hidden';
    patientProgress?: 'bar' | 'both' | 'percent';
    peopleSuggestions?: string[];
    peopleColumns?: string[];
    peopleHidden?: string[];
    peopleCollapsed?: string[];
    patientTransport?: 'status' | 'locate' | 'open';
};
export type TabMode = 'icons' | 'labels' | 'both' | 'responsive';
export type Group = {
    kind: 'row' | 'column' | 'tabs';
    children: Tree[];
    names?: string[];
    icons?: string[];
    edge?: 'top' | 'bottom' | 'left' | 'right';
    tabMode?: 'individual' | Exclude<TabMode, 'responsive'>;
    modes?: TabMode[];
    initial?: number;
    /** Stable references for restoring the active tab across renames and reordering. */
    tabGroupId?: string;
    tabIds?: string[];
    sizes?: string[];
    /** Pixel measurements from the synthetic editor preview. Zero means no measurement yet. */
    measured?: number[];
    /** Per-track ceiling in pixels, or auto for no ceiling. */
    limits?: string[];
};
export type Tree = Item | Group;
export interface Layout {
    /** SimModus presentation survives copying, renaming and cross-edition sharing. */
    simMode?: boolean;
    id: string;
    name: string;
    root: Tree;
    navigation: 'header' | 'footer';
}
export type Text = (key: string, values?: Record<string, string | number>) => string;
export type Edit = (layout: Layout | null, duplicate?: boolean) => void;
