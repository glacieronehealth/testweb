/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { BrokenReference, PageReference } from '../interfaces/PageAdmin.ts';

// Readable form of a reference, for the warning before a rename or delete.
export function describeReference(ref: PageReference): string {
    switch (ref.kind) {
        case 'home':
            return 'Site config: home page';
        case 'defaultHeader':
            return 'Site config: default header';
        case 'defaultFooter':
            return 'Site config: default footer';
        case 'headerId':
            return `Header of page "${ref.source}"`;
        case 'footerId':
            return `Footer of page "${ref.source}"`;
        case 'menu':
            return `Menu item "${ref.label ?? ''}" in "${ref.source}"`;
        case 'link':
            return `Text link in "${ref.source}"`;
    }
}

export function describeBrokenReference(ref: BrokenReference): string {
    return `${describeReference(ref)} points to "${ref.target}"`;
}

export interface PageFilterResult {
    pages: string[];
    // Number of matches before the limit was applied.
    total: number;
}

// Case-insensitive substring match; only the first `limit` matches are returned to keep long lists fast.
export function filterPages(pages: string[], query: string, limit: number): PageFilterResult {
    const needle = query.trim().toLowerCase();
    const matches = needle === '' ? pages : pages.filter((id) => id.includes(needle));
    return { pages: matches.slice(0, limit), total: matches.length };
}

// Same two ids as the server's PROTECTED_PAGES: they can be neither renamed nor deleted.
export const PROTECTED_PAGE_IDS: readonly string[] = ['site/default_header', 'site/default_footer'];

// Page ids for pickers: the `site/` documents (header and footer designs) first, the rest alphabetical.
export function pickerOrder(pages: string[]): string[] {
    const isSite = (id: string) => id.startsWith('site/');
    return [...pages].sort((a, b) => Number(isSite(b)) - Number(isSite(a)) || a.localeCompare(b));
}
