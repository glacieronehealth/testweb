/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { Language } from '../interfaces/Language.ts';

// Built-in language names for common codes (the site may name its languages itself via `label`).
export const LANGUAGE_NAMES: Record<string, string> = {
    ar: 'العربية',
    cs: 'Čeština',
    de: 'Deutsch',
    el: 'Ελληνικά',
    en: 'English',
    es: 'Español',
    fi: 'Suomi',
    fr: 'Français',
    he: 'עברית',
    hu: 'Magyar',
    it: 'Italiano',
    ja: '日本語',
    ko: '한국어',
    nl: 'Nederlands',
    pl: 'Polski',
    pt: 'Português',
    ru: 'Русский',
    sk: 'Slovenčina',
    sv: 'Svenska',
    tr: 'Türkçe',
    uk: 'Українська',
    zh: '中文',
};

// The display name of a language code: the label the site configured for it,
// else the built-in name, else the code itself.
export function languageName(code: string, siteLanguages: Language[] = []): string {
    const site = siteLanguages.find((language) => language.code === code);
    if (site?.label) return site.label;
    return LANGUAGE_NAMES[code] ?? code;
}
