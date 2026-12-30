/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { LanguageCode } from '../interfaces/LanguageCode.ts';
import type { SiteConfig } from '../interfaces/SiteConfig.ts';
import { isLanguageCodeArray } from './languageCode.ts';
import { isValidPageId } from './pageId.ts';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
    home: 'main',
    defaultHeader: 'site/default_header',
    defaultFooter: 'site/default_footer',
    title: '',
    description: '',
    defaultLanguage: '',
    languages: [] as LanguageCode[],
};

function validId(value: unknown, fallback: string): string {
    return isValidPageId(value) ? value : fallback;
}

function languageCodes(value: unknown, fallback: LanguageCode[]): LanguageCode[] {
    if (isLanguageCodeArray(value)) {
        return value;
    }
    return fallback;
}

function text(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

// Takes over the valid fields of the parsed `sped.json`; everything else falls back to the defaults.
export function parseSiteConfig(data: unknown): SiteConfig {
    const raw = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
    return {
        home: validId(raw.home, DEFAULT_SITE_CONFIG.home),
        defaultHeader: validId(raw.defaultHeader, DEFAULT_SITE_CONFIG.defaultHeader),
        defaultFooter: validId(raw.defaultFooter, DEFAULT_SITE_CONFIG.defaultFooter),
        title: text(raw.title),
        description: text(raw.description),
        defaultLanguage: text(raw.defaultLanguage),
        languages: languageCodes(raw.languages, DEFAULT_SITE_CONFIG.languages),
    };
}
