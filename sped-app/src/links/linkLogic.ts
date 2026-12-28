/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
// Links in text. Internal links point to a page as `?page=<id>` (the same URL the router uses, for the home
// page too: one uniform format); everything else is an external link limited to http(s) and mailto.
// Rename/delete of pages recognise exactly the internal format (see server/htmlLinks.js).

const PAGE_PREFIX = '?page=';

export function pageLink(pageId: string): string {
    return `${PAGE_PREFIX}${pageId}`;
}

// The page id of an internal link, or null if `href` is no internal link.
export function pageIdOfLink(href: string): string | null {
    return href.startsWith(PAGE_PREFIX) ? href.slice(PAGE_PREFIX.length) : null;
}

// Characters that never belong into a link target we accept.
const FORBIDDEN = /[\s<>"'`\\]/;

// The cleaned-up external link for the user's input, or null if it is not acceptable.
export function normalizeExternalLink(input: string): string | null {
    const url = input.trim();
    if (url === '' || FORBIDDEN.test(url)) return null;
    if (/^mailto:[^@]+@[^@]+$/i.test(url)) return url;
    if (!/^https?:\/\//i.test(url)) return null;
    try {
        return new URL(url).host === '' ? null : url;
    } catch {
        return null;
    }
}

// What the editor accepts as a link target (also when it reads stored content): internal links and acceptable external ones.
export function isAllowedLinkHref(href: string): boolean {
    return pageIdOfLink(href) !== null || normalizeExternalLink(href) !== null;
}
