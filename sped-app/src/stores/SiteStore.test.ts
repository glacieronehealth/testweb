/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONFIG } from '../pages/siteConfig.ts';
import { SiteStore } from './SiteStore.ts';

describe('SiteStore', () => {
    it('adopts a saved config and keeps the old one if saving fails', async () => {
        const next = { ...DEFAULT_SITE_CONFIG, home: 'start' };
        const store = new SiteStore({ loadConfig: () => Promise.resolve(DEFAULT_SITE_CONFIG) }, { saveConfig: () => Promise.resolve() });
        expect(await store.save(next)).toBe(true);
        expect(store.config).toEqual(next);

        const failing = new SiteStore(
            { loadConfig: () => Promise.resolve(DEFAULT_SITE_CONFIG) },
            { saveConfig: () => Promise.reject(new Error('Unknown page')) },
        );
        expect(await failing.save(next)).toBe(false);
        expect(failing.config).toEqual(DEFAULT_SITE_CONFIG);
        expect(failing.saveError).toBe('Unknown page');
    });

    it('uses the home page from the loaded config when no page is requested', async () => {
        const store = new SiteStore({ loadConfig: () => Promise.resolve({ ...DEFAULT_SITE_CONFIG, home: 'start' }) });
        expect(store.pageIdFor('')).toBe('main');

        await store.load();

        expect(store.pageIdFor('')).toBe('start');
        expect(store.pageIdFor('?page=docs/a')).toBe('docs/a');
        expect(store.href('start')).toBe('./');
        expect(store.href('docs/a')).toBe('?page=docs/a');
    });
});
