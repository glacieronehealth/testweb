/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { BundleWriter, TranslationBundle } from '../interfaces/TranslationBundle.ts';

export class HttpBundleWriter implements BundleWriter {
    async saveBundle(bundleId: string, entries: TranslationBundle): Promise<void> {
        const res = await fetch('api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'save-bundle', bundleId, content: entries }),
        });
        if (!res.ok) {
            const body = (await res.json().catch(() => null)) as { error?: string } | null;
            throw new Error(body?.error ?? `HTTP ${String(res.status)}`);
        }
    }
}
