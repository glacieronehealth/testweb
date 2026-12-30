/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { Language } from './Language.ts';


// Site-wide settings from `sped.json`: tiny on purpose, no page list (see DESIGN.md).
export interface SiteConfig {
    // pageId of the start page.
    home: string;
    // pageIds of the documents rendered above and below every page (a page may override them).
    defaultHeader: string;
    defaultFooter: string;
    // Name of the site and its default description; empty = not set (see pages/pageMeta.ts).
    title: string;
    description: string;
    // Code of the site's default language; empty = not set. Must name one of `languages`.
    defaultLanguage: string;
    // The site's languages, ordered.
    languages: Language[];
}

// Contract for loading the site config. Never rejects: a missing or invalid
// config yields the built-in defaults, so the site keeps working.
export interface SiteRepository {
    loadConfig(): Promise<SiteConfig>;
}

// Contract for saving the site config (dev mode only). Rejects with the server's message.
export interface SiteConfigWriter {
    saveConfig(config: SiteConfig): Promise<void>;
}
