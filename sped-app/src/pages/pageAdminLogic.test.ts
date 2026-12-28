/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { describeBrokenReference, describeReference, filterPages, pickerOrder } from './pageAdminLogic.ts';

describe('describeReference', () => {
    it('names the place of each kind of reference', () => {
        expect(describeReference({ source: 'sped.json', kind: 'home' })).toBe('Site config: home page');
        expect(describeReference({ source: 'a', kind: 'footerId' })).toBe('Footer of page "a"');
        expect(describeReference({ source: 'site/default_header', kind: 'menu', label: 'News' })).toBe(
            'Menu item "News" in "site/default_header"',
        );
        expect(describeReference({ source: 'a', kind: 'link' })).toBe('Text link in "a"');
    });

    it('adds the missing target to a broken reference', () => {
        expect(describeBrokenReference({ source: 'a', kind: 'link', target: 'gone' })).toBe('Text link in "a" points to "gone"');
    });
});

describe('filterPages', () => {
    const pages = ['main', 'reports/2026/q1', 'reports/2026/q2', 'imprint'];

    it('matches case-insensitively anywhere in the id', () => {
        expect(filterPages(pages, ' REPORTS ', 10)).toEqual({ pages: ['reports/2026/q1', 'reports/2026/q2'], total: 2 });
        expect(filterPages(pages, 'zzz', 10)).toEqual({ pages: [], total: 0 });
    });

    it('limits the result but reports the total', () => {
        expect(filterPages(pages, '', 3)).toEqual({ pages: pages.slice(0, 3), total: 4 });
    });
});

describe('pickerOrder', () => {
    it('puts site documents first and keeps the input unchanged', () => {
        const pages = ['main', 'site/default_header', 'about', 'site/default_footer'];
        expect(pickerOrder(pages)).toEqual(['site/default_footer', 'site/default_header', 'about', 'main']);
        expect(pages[0]).toBe('main');
    });
});
