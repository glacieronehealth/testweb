/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */

// A translation bundle: the set of translations of a page (code → pageId, see "I18N / translations" in DESIGN.md).
export type TranslationBundle = Record<string, string>;

// Contract for loading translation bundles. Never rejects: a missing or damaged
// bundle means "no translations", so the site keeps working.
export interface BundleRepository {
    loadBundle(bundleId: string): Promise<TranslationBundle>;
    // Ids of the existing bundles (dev-only endpoint); empty when unavailable.
    listBundles(): Promise<string[]>;
}

// Contract for saving translation bundles (dev mode only). The server upserts; rejects with its message.
export interface BundleWriter {
    saveBundle(bundleId: string, entries: TranslationBundle): Promise<void>;
}
