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

// The built-in name of a code, if it is a predefined language (such codes keep their
// built-in name and are not named by the site).
export function builtinLanguageName(code: string): string | undefined {
    return LANGUAGE_NAMES[code.trim()];
}

// The languages as they should be stored: codes and labels are trimmed; a predefined code
// drops its label (the built-in name is canonical); an empty label becomes no label.
export function normalizeLanguages(languages: Language[]): Language[] {
    return languages.map((language) => {
        const code = language.code.trim();
        const label = language.label?.trim() ?? '';
        if (builtinLanguageName(code) !== undefined || !label) return { code };
        return { code, label };
    });
}

// The codes used by more than one row (compared trimmed), in first-seen order.
export function duplicateLanguageCodes(languages: Language[]): string[] {
    const counts = new Map<string, number>();
    for (const language of languages) {
        const code = language.code.trim();
        counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return [...counts.entries()].filter(([, count]) => count > 1).map(([code]) => code);
}
