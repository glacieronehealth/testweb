/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { SiteConfig, SiteConfigWriter } from '../interfaces/SiteConfig.ts';

export class HttpSiteConfigWriter implements SiteConfigWriter {
    async saveConfig(config: SiteConfig): Promise<void> {
        const res = await fetch('api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'save-site-config', config }),
        });
        if (!res.ok) {
            const body = (await res.json().catch(() => null)) as { error?: string } | null;
            throw new Error(body?.error ?? `HTTP ${String(res.status)}`);
        }
    }
}
