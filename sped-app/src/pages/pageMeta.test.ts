/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import type { TreeNode } from '../interfaces/TreeNode.ts';
import { DEFAULT_SITE_CONFIG } from './siteConfig.ts';
import { FALLBACK_TITLE, pageMeta } from './pageMeta.ts';

const page = (props: Record<string, unknown>): TreeNode => ({ id: 'r', type: 'section', props, children: [] });
const site = (title: string, description = '') => ({ ...DEFAULT_SITE_CONFIG, title, description });
const set = { en: 'pages/about', de: 'pages_de/about' };

describe('pageMeta', () => {
    it('combines page and site title', () => {
        expect(pageMeta(page({ title: 'Q1' }), site('Reports'), {}, 'x')).toEqual({ title: 'Q1 – Reports', description: '', lang: '' });
    });

    it('falls back from page to site to the built-in title', () => {
        expect(pageMeta(page({}), site('Reports', 'All of them'), {}, 'x').title).toBe('Reports');
        expect(pageMeta(page({ title: 'Q1' }), site(''), {}, 'x').title).toBe('Q1');
        expect(pageMeta(null, site(''), {}, 'x').title).toBe(FALLBACK_TITLE);
    });

    it('prefers the page description and ignores blanks and non-texts', () => {
        expect(pageMeta(page({ description: ' Own ' }), site('', 'Site'), {}, 'x').description).toBe('Own');
        expect(pageMeta(page({ description: '  ', title: 5 }), site('', 'Site'), {}, 'x')).toEqual({ title: FALLBACK_TITLE, description: 'Site', lang: '' });
    });

    it('takes the language of the page\'s translation entry', () => {
        expect(pageMeta(null, site(''), set, 'pages/about').lang).toBe('en');
        expect(pageMeta(null, site(''), set, 'pages_de/about').lang).toBe('de');
    });

    it('falls back to the site default language, else to no language', () => {
        expect(pageMeta(null, { ...site(''), defaultLanguage: 'en' }, set, 'other').lang).toBe('en');
        expect(pageMeta(null, { ...site(''), defaultLanguage: 'en' }, {}, 'other').lang).toBe('en');
        expect(pageMeta(null, site(''), set, 'other').lang).toBe('');
    });
});
