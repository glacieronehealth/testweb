/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { Language } from '../interfaces/Language.ts';
import type { SiteConfig } from '../interfaces/SiteConfig.ts';
import { isValidPageId } from './pageId.ts';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
    home: 'main',
    defaultHeader: 'site/default_header',
    defaultFooter: 'site/default_footer',
    title: '',
    description: '',
    defaultLanguage: '',
    languages: [] as Language[],
};

function validId(value: unknown, fallback: string): string {
    return isValidPageId(value) ? value : fallback;
}

function isLanguage(value: unknown): value is Language {
    const language = value as Language;
    return (
        typeof language.code === 'string' &&
        language.code.length > 0 &&
        (language.label === undefined || (typeof language.label === 'string' && language.label.length > 0))
    );
}

// Lenient: damaged entries are dropped individually, the rest is kept.
function validLanguages(value: unknown): Language[] {
    return Array.isArray(value) ? value.filter(isLanguage) : [];
}

function text(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

// Takes over the valid fields of the parsed `sped.json`; everything else falls back to the defaults.
// `languages` and `defaultLanguage` are a pair: the default language must name one of the
// configured codes, else both fields fall back to the defaults.
export function parseSiteConfig(data: unknown): SiteConfig {
    const raw = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
    const config: SiteConfig = {
        home: validId(raw.home, DEFAULT_SITE_CONFIG.home),
        defaultHeader: validId(raw.defaultHeader, DEFAULT_SITE_CONFIG.defaultHeader),
        defaultFooter: validId(raw.defaultFooter, DEFAULT_SITE_CONFIG.defaultFooter),
        title: text(raw.title),
        description: text(raw.description),
        defaultLanguage: '',
        languages: DEFAULT_SITE_CONFIG.languages,
    };
    const languages = validLanguages(raw.languages);
    if (languages.some((lang) => lang.code === raw.defaultLanguage)) {
        config.languages = languages;
        config.defaultLanguage = text(raw.defaultLanguage);
    }
    return config;
}
