/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { builtinLanguageName, duplicateLanguageCodes, languageName, normalizeLanguages } from './languageNames.ts';

describe('languageName', () => {
    const siteLanguages = [{ code: 'de', label: 'German' }];

    it('uses the label the site configured for the code', () => {
        expect(languageName('de', siteLanguages)).toBe('German');
    });

    it('falls back to the built-in name, then to the code itself', () => {
        expect(languageName('en', siteLanguages)).toBe('English');
        expect(languageName('de')).toBe('Deutsch');
        expect(languageName('xx')).toBe('xx');
    });
});

describe('builtinLanguageName', () => {
    it('names the predefined codes (trimmed), nothing else', () => {
        expect(builtinLanguageName('en')).toBe('English');
        expect(builtinLanguageName(' de ')).toBe('Deutsch');
        expect(builtinLanguageName('zh-Hans')).toBeUndefined();
    });
});

describe('normalizeLanguages', () => {
    it('trims, drops the label of predefined codes, and turns an empty label into no label', () => {
        expect(normalizeLanguages([
            { code: ' en ', label: 'My English' },
            { code: 'de' },
            { code: 'zh-Hans', label: '  Chinese, Simplified ' },
            { code: 'xx', label: '   ' },
        ])).toEqual([
            { code: 'en' },
            { code: 'de' },
            { code: 'zh-Hans', label: 'Chinese, Simplified' },
            { code: 'xx' },
        ]);
    });
});

describe('duplicateLanguageCodes', () => {
    it('reports codes used more than once (compared trimmed), in first-seen order', () => {
        expect(duplicateLanguageCodes([
            { code: 'en' },
            { code: 'en' },
            { code: 'de' },
            { code: ' de ' },
            { code: 'fr' },
        ])).toEqual(['en', 'de']);
    });

    it('reports none for a valid list', () => {
        expect(duplicateLanguageCodes([{ code: 'en' }, { code: 'de' }])).toEqual([]);
    });
});
