/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { bundleFromRows, parseTranslationBundle } from './translationBundle.ts';

describe('parseTranslationBundle', () => {
    it('takes over code → pageId entries', () => {
        expect(parseTranslationBundle({ en: 'pages/about', de: 'pages_de/about' })).toEqual({ en: 'pages/about', de: 'pages_de/about' });
    });

    it('drops damaged entries and keeps the rest', () => {
        expect(parseTranslationBundle({ en: 'pages/about', '': 'pages/x', fr: 5, es: '../x', it: '' })).toEqual({ en: 'pages/about' });
    });

    it('yields an empty set for anything that is not an object', () => {
        for (const data of [null, undefined, 'x', 5, [], [5]]) {
            expect(parseTranslationBundle(data)).toEqual({});
        }
    });
});

describe('bundleFromRows', () => {
    it('trims codes and targets and drops rows without either', () => {
        expect(bundleFromRows([
            { code: ' en ', target: ' pages/about ' },
            { code: '', target: 'pages/about' },
            { code: 'de', target: '' },
            { code: 'fr', target: 'pages_fr/about' },
        ])).toEqual({ en: 'pages/about', fr: 'pages_fr/about' });
    });

    it('lets a later row win a repeated code', () => {
        expect(bundleFromRows([{ code: 'en', target: 'a' }, { code: 'en', target: 'b' }])).toEqual({ en: 'b' });
    });
});
