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

describe('pageMeta', () => {
    it('combines page and site title', () => {
        expect(pageMeta(page({ title: 'Q1' }), site('Reports'))).toEqual({ title: 'Q1 – Reports', description: '' });
    });

    it('falls back from page to site to the built-in title', () => {
        expect(pageMeta(page({}), site('Reports', 'All of them')).title).toBe('Reports');
        expect(pageMeta(page({ title: 'Q1' }), site('')).title).toBe('Q1');
        expect(pageMeta(null, site('')).title).toBe(FALLBACK_TITLE);
    });

    it('prefers the page description and ignores blanks and non-texts', () => {
        expect(pageMeta(page({ description: ' Own ' }), site('', 'Site')).description).toBe('Own');
        expect(pageMeta(page({ description: '  ', title: 5 }), site('', 'Site'))).toEqual({ title: FALLBACK_TITLE, description: 'Site' });
    });
});
