/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { languageName } from './languageNames.ts';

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
