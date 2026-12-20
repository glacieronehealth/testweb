import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONFIG, parseSiteConfig } from './siteConfig.ts';

describe('parseSiteConfig', () => {
    it('takes over valid fields and defaults the rest', () => {
        expect(parseSiteConfig({ home: 'start/here', defaultHeader: 'x/head' })).toEqual({
            ...DEFAULT_SITE_CONFIG,
            home: 'start/here',
            defaultHeader: 'x/head',
        });
    });

    it('takes over title and description if they are texts', () => {
        expect(parseSiteConfig({ title: 'My site', description: 7 })).toEqual({ ...DEFAULT_SITE_CONFIG, title: 'My site' });
    });

    it('falls back to the defaults for anything invalid', () => {
        for (const data of [null, undefined, 'x', 5, [], {}, { home: '../x' }, { home: 7 }, { home: 'pgd' }, { defaultHeader: '../x', defaultFooter: 5 }]) {
            expect(parseSiteConfig(data)).toEqual(DEFAULT_SITE_CONFIG);
        }
    });
});
