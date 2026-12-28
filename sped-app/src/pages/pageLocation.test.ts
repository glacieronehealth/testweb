/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { pageHref, requestedPageId } from './pageLocation.ts';

describe('requestedPageId', () => {
    it('reads the page parameter', () => {
        expect(requestedPageId('?page=about')).toBe('about');
        expect(requestedPageId('?x=1&page=docs/a')).toBe('docs/a');
    });

    it('returns null without a parameter and keeps empty or odd values for validation', () => {
        expect(requestedPageId('')).toBeNull();
        expect(requestedPageId('?x=1')).toBeNull();
        expect(requestedPageId('?page=')).toBe('');
        expect(requestedPageId('?page=../x')).toBe('../x');
    });
});

describe('pageHref', () => {
    it('links the home page without a query and other pages with one', () => {
        expect(pageHref('main', 'main')).toBe('./');
        expect(pageHref('docs/a', 'main')).toBe('?page=docs/a');
    });
});
