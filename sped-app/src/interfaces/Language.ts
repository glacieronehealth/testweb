/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */

// One language of the site (see the `languages` field of `sped.json`).
// `label` is the display name; if absent, a built-in name or the code itself is shown (pages/languageNames.ts).
export interface Language {
    code: string;
    label?: string;
}
