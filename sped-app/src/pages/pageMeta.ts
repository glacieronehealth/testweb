/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { SiteConfig } from '../interfaces/SiteConfig.ts';
import type { TranslationBundle } from '../interfaces/TranslationBundle.ts';
import type { TreeNode } from '../interfaces/TreeNode.ts';
import { stringProp } from '../interfaces/TreeNode.ts';

// Shown when neither page nor site has a title.
export const FALLBACK_TITLE = 'Static Page Editor (SPEd)';

export interface PageMeta {
    title: string;
    description: string;
    // The value of `<html lang>`; empty = no attribute (the page and the site name no language).
    lang: string;
}

// Tab title, meta description and language of a page: its own root props `title` / `description`
// and the language of its translation entry, the site's as fallback. The title reads "Page – Site" if both exist.
export function pageMeta(root: TreeNode | null, config: SiteConfig, translations: TranslationBundle, pageId: string): PageMeta {
    const own = (key: string) => (root ? stringProp(root, key).trim() : '');
    const pageTitle = own('title');
    const siteTitle = config.title.trim();
    return {
        title: pageTitle !== '' && siteTitle !== '' ? `${pageTitle} – ${siteTitle}` : pageTitle || siteTitle || FALLBACK_TITLE,
        description: own('description') || config.description.trim(),
        lang: langOf(pageId, translations, config.defaultLanguage),
    };
}

// The code of the entry that names this page; the site's default language if the page is in no set.
function langOf(pageId: string, translations: TranslationBundle, defaultLanguage: string): string {
    for (const [code, id] of Object.entries(translations)) {
        if (id === pageId) return code;
    }
    return defaultLanguage;
}
