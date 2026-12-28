/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { frameIds } from './pageFrame.ts';
import { DEFAULT_SITE_CONFIG } from './siteConfig.ts';

const page = (props?: Record<string, unknown>) => ({ id: 'a', type: 'section' as const, props });

describe('frameIds', () => {
    it('uses the site defaults without page overrides', () => {
        const defaults = { header: DEFAULT_SITE_CONFIG.defaultHeader, footer: DEFAULT_SITE_CONFIG.defaultFooter };
        expect(frameIds(page(), DEFAULT_SITE_CONFIG)).toEqual(defaults);
        expect(frameIds(null, DEFAULT_SITE_CONFIG)).toEqual(defaults);
    });

    it('prefers valid page overrides and ignores invalid ones', () => {
        expect(frameIds(page({ headerId: 'site/other', footerId: '../x' }), DEFAULT_SITE_CONFIG)).toEqual({
            header: 'site/other',
            footer: DEFAULT_SITE_CONFIG.defaultFooter,
        });
    });
});
