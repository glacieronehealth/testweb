/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { TranslationBundle } from '../interfaces/TranslationBundle.ts';
import { isValidPageId } from './pageId.ts';

// Takes over the valid entries (code → pageId) of a parsed bundle; damaged entries are dropped individually.
export function parseTranslationBundle(data: unknown): TranslationBundle {
    const bundle: TranslationBundle = {};
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return bundle;
    for (const [code, pageId] of Object.entries(data as Record<string, unknown>)) {
        if (code && typeof pageId === 'string' && isValidPageId(pageId)) {
            bundle[code] = pageId;
        }
    }
    return bundle;
}
