/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
// Query routing: the page is chosen by `?page=<pageId>`; no parameter means the home page.
// All knowledge of the URL scheme lives here, so another scheme (real paths,
// pre-rendering) only has to replace this module.

// The pageId requested by a location search string (e.g. "?page=about"), or null if there is none.
// The value is not validated here: the page loader treats an invalid id as a missing page.
export function requestedPageId(search: string): string | null {
    return new URLSearchParams(search).get('page');
}

// Relative link to a page (relative to the folder index.html is served from).
// Valid page ids only contain URL-safe characters, so they need no encoding.
export function pageHref(pageId: string, home: string): string {
    return pageId === home ? './' : `?page=${pageId}`;
}
