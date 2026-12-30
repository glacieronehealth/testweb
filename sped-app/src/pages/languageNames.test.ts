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
    it('uses the label if present', () => {
        expect(languageName({ code: 'de', label: 'German' })).toBe('German');
    });

    it('falls back to the built-in name, then to the code itself', () => {
        expect(languageName({ code: 'en' })).toBe('English');
        expect(languageName({ code: 'de' })).toBe('Deutsch');
        expect(languageName({ code: 'xx' })).toBe('xx');
    });
});
