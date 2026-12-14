import { readFileSync } from 'node:fs';
import { transformSync } from 'esbuild';
import type { Route } from '@playwright/test';

let native: string | undefined;

// Keep the deferred browser script and its URL identical across Playwright, Tampermonkey and the PR score.
export function readFixture(name: string): string {
    const read = (file: string) => readFileSync(new URL(`./fixtures/${file}`, import.meta.url), 'utf8');
    if (name === 'native.js') return native ??= transformSync(read('native.ts'), { loader: 'ts' }).code;
    return read(name);
}

export function fulfillFixture(route: Route, pathname: string, pages: Record<string, string>) {
    if (pathname === '/fixture/native.js') return route.fulfill({ contentType: 'application/javascript', body: readFixture('native.js') });
    if (pathname === '/fixture/native.css') return route.fulfill({ contentType: 'text/css', body: readFixture('native.css') });
    const page = pages[pathname];
    return page ? route.fulfill({ contentType: 'text/html', body: readFixture(page) }) : route.fulfill({ status: 404 });
}
