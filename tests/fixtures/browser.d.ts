// Test-only bindings installed by the Playwright harness and native fixture.
interface Window {
    unsafeWindow: Window;
    __readValues(): Promise<Record<string, unknown>>;
    __writeValue(key: string, value: unknown): Promise<void>;
    __receiveValue(key: string, value: unknown): void;
    __gmReady: Promise<void>;
    __testInstaller: boolean;
    __fixtureStartsInstaller: boolean;
    __transportRequests: Array<{ url: string; at: number }>;
    __menuCommands: Map<string, () => void>;
    GM_getValue(key: string, fallback?: unknown): unknown;
    GM_setValue(key: string, value: unknown): void;
    GM_addValueChangeListener(key: string, listener: (key: string, old: unknown, value: unknown, remote: boolean) => void): void;
    GM_addStyle(css: string): HTMLStyleElement;
    GM_registerMenuCommand(label: string, action: () => void, options?: { id?: number }): number;
    GM_xmlhttpRequest(details: {
        url: string;
        onload(response: { status: number; finalUrl?: string; responseText?: string }): void;
        onerror(response?: { status: number }): void;
    }): void;
    __nativeActions: number;
    __nativeFramesShown: number;
    __chatSubmits: number;
    __categorySwitches: number;
    __mapResizes: number;
    __stickyResizes: number;
    __buildingFilterClicks: number;
    __buildingScrolls: number;
    __pointer: number;
    __missionAtDomReady: string;
    __switchedTo: string;
    __notReloaded: boolean;
    __firstResponderActions: string[];
    __footerLinks: Element[];
    __bindBuildingFilters(): void;
    __nativeCountdown: Element;
    __nativeToggle: Element;
    __nativePersonnel: Element;
    __nativeFoam: Element;
    __themeControl: Element;
    __parked: Element;
    __filterNode: Element;
    __filterCounter: Element;
    __allianceFixtureCounter: Element;
    __allianceActionsGroup: Element;
    __missionFrame: HTMLIFrameElement;
    __card: Element;
    __countdownTimer: ReturnType<typeof setInterval>;
    __unitTimer: ReturnType<typeof setInterval>;
    addChat(kind: string): void;
    oneLine(cell: Element): boolean;
    switchWorld(href: string): void;
    corruptRan: boolean;
    requirementReads: number;
}

declare const GM_setValue: Window['GM_setValue'];
declare const GM_getValue: Window['GM_getValue'];
declare const GM_addValueChangeListener: Window['GM_addValueChangeListener'];

// Small bundles exposed by v2-sim-model and v2-sim-needs.
interface Window {
    sim: {
        readSimModel: typeof import('../../src/v2/modules/sim/model.ts').readSimModel;
        planSimVehicles: typeof import('../../src/v2/modules/sim/plan.ts').planSimVehicles;
        fillTemplate: typeof import('../../src/v2/modules/sim/template.ts').fillTemplate;
        validTemplates: typeof import('../../src/v2/modules/sim/template.ts').validTemplates;
        needs: typeof import('../../src/v2/modules/sim/needs.ts');
        icons: typeof import('../../src/v2/modules/sim/icons.ts');
        types: typeof import('../../src/v2/modules/sim/types.ts');
    };
}

interface Window {
    map: { getContainer(): HTMLElement | null; invalidateSize(): number };
    lssRedesignStart(source: string): void;
}
