import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONFIG, parseSiteConfig } from './siteConfig.ts';

describe('parseSiteConfig', () => {
    it('takes over a valid home page', () => {
        expect(parseSiteConfig({ home: 'start/here' })).toEqual({ home: 'start/here' });
    });

    it('falls back to the defaults for anything invalid', () => {
        for (const data of [null, undefined, 'x', 5, [], {}, { home: '../x' }, { home: 7 }, { home: 'pgd' }]) {
            expect(parseSiteConfig(data)).toEqual(DEFAULT_SITE_CONFIG);
        }
    });
});
