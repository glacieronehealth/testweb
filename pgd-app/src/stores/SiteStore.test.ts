import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONFIG } from '../pages/siteConfig.ts';
import { SiteStore } from './SiteStore.ts';

describe('SiteStore', () => {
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
