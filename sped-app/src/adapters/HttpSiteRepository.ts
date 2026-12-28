/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { SiteConfig, SiteRepository } from '../interfaces/SiteConfig.ts';
import { DEFAULT_SITE_CONFIG, parseSiteConfig } from '../pages/siteConfig.ts';

// Loads `sped.json` relative to the folder index.html is served from.
export class HttpSiteRepository implements SiteRepository {
    async loadConfig(): Promise<SiteConfig> {
        try {
            const res = await fetch('sped.json');
            if (!res.ok) return DEFAULT_SITE_CONFIG;
            return parseSiteConfig(await res.json());
        } catch {
            return DEFAULT_SITE_CONFIG;
        }
    }
}
