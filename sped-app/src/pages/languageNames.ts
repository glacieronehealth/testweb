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

// The display name of a language: its label, else the built-in name for the code, else the code itself.
export function languageName(language: Language): string {
    if (language.label) return language.label;
    return LANGUAGE_NAMES[language.code] ?? language.code;
}
