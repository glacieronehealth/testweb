/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { BundleRepository, TranslationBundle } from '../interfaces/TranslationBundle.ts';
import { parseTranslationBundle } from '../pages/translationBundle.ts';

// Loads `<bundleId>.json` relative to the folder index.html is served from.
export class HttpBundleRepository implements BundleRepository {
    async loadBundle(bundleId: string): Promise<TranslationBundle> {
        try {
            const res = await fetch(`${bundleId}.json`);
            if (!res.ok) return {};
            return parseTranslationBundle(await res.json());
        } catch {
            return {};
        }
    }

    async listBundles(): Promise<string[]> {
        try {
            const res = await fetch('api/bundles');
            if (!res.ok) return [];
            const data = (await res.json()) as unknown;
            return Array.isArray(data) ? data.filter((id): id is string => typeof id === 'string') : [];
        } catch {
            return [];
        }
    }
}
