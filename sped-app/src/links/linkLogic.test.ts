/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { isAllowedLinkHref, normalizeExternalLink, pageIdOfLink, pageLink } from './linkLogic.ts';

describe('internal links', () => {
    it('round-trips page ids', () => {
        expect(pageLink('reports/2026/q1')).toBe('?page=reports/2026/q1');
        expect(pageIdOfLink(pageLink('main'))).toBe('main');
        expect(pageIdOfLink('https://example.com/?page=x')).toBeNull();
    });
});

describe('normalizeExternalLink', () => {
    it('accepts http(s) and mailto addresses', () => {
        expect(normalizeExternalLink(' https://example.com/a?b=c#d ')).toBe('https://example.com/a?b=c#d');
        expect(normalizeExternalLink('HTTP://example.com')).toBe('HTTP://example.com');
        expect(normalizeExternalLink('mailto:me@example.com')).toBe('mailto:me@example.com');
    });

    it('rejects other schemes, malformed and suspicious input', () => {
        for (const input of [
            '', 'example.com', 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', 'ftp://example.com',
            'https://', 'https://exa mple.com', 'https://example.com/"onmouseover="x', 'mailto:nobody', '//example.com', '?page=a',
        ]) {
            expect(normalizeExternalLink(input), input).toBeNull();
        }
    });
});

describe('isAllowedLinkHref', () => {
    it('allows internal and acceptable external links only', () => {
        expect(isAllowedLinkHref('?page=a')).toBe(true);
        expect(isAllowedLinkHref('https://example.com')).toBe(true);
        expect(isAllowedLinkHref('javascript:alert(1)')).toBe(false);
        expect(isAllowedLinkHref('')).toBe(false);
    });
});
