/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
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
        for (const data of [null, undefined, 'x', 5, [], {}, { home: '../x' }, { home: 7 }, { home: 'sped' }, { defaultHeader: '../x', defaultFooter: 5 }]) {
            expect(parseSiteConfig(data)).toEqual(DEFAULT_SITE_CONFIG);
        }
    });

    const languages = [
        { code: 'en', label: 'English' },
        { code: 'de' },
    ];

    it('takes over languages (label optional) and a matching defaultLanguage', () => {
        expect(parseSiteConfig({ languages, defaultLanguage: 'de' })).toEqual({ ...DEFAULT_SITE_CONFIG, languages, defaultLanguage: 'de' });
    });

    it('drops damaged entries and keeps the rest', () => {
        expect(
            parseSiteConfig({ languages: [{ code: 'en', label: 'English' }, { code: 5 }, { code: 'en', label: '' }], defaultLanguage: 'en' }),
        ).toEqual({ ...DEFAULT_SITE_CONFIG, languages: [{ code: 'en', label: 'English' }], defaultLanguage: 'en' });
    });

    it('ignores languages and defaultLanguage if the default language names no configured code', () => {
        for (const data of [
            { languages, defaultLanguage: 'fr' },
            { languages, defaultLanguage: 5 },
            { languages, defaultLanguage: '' },
            { defaultLanguage: 'en' },
            { languages: [{ code: 'en', label: 'English' }, { code: 5 }], defaultLanguage: 'de' },
            { languages: [{ code: 'en', label: '' }], defaultLanguage: 'en' },
        ]) {
            expect(parseSiteConfig(data)).toEqual(DEFAULT_SITE_CONFIG);
        }
    });
});
