// What one module offers another on the same page, such as the desktop's panels for the LSSR window. A module asks
// for a service by name and gets it as soon as it is there, whatever order the modules start in.

import type { Module } from './modules.ts';
import type { DesktopService } from '../modules/desktop/index.js';
import type { SkinService } from '../modules/skins/index.js';

interface ServiceByName {
    desktop: DesktopService;
    features: readonly Module[];
    skins: SkinService;
}

type ServiceName = keyof ServiceByName;
// Both maps preserve the association between each name and its service type.
const services = new Map<ServiceName, ServiceByName[ServiceName]>();
const waiting = new Map<ServiceName, Array<(service: never) => void>>();

export function provide<Name extends ServiceName>(name: Name, service: ServiceByName[Name]) {
    services.set(name, service);
    for (const callback of (waiting.get(name) ?? []) as Array<(service: ServiceByName[Name]) => void>) callback(service);
    waiting.delete(name);
}

/** Calls back with the service once it is provided; a module that never starts on this page never calls back. */
export function use<Name extends ServiceName>(name: Name, callback: (service: ServiceByName[Name]) => void) {
    if (services.has(name)) callback(services.get(name) as ServiceByName[Name]);
    else waiting.set(name, [...(waiting.get(name) ?? []), callback]);
}
