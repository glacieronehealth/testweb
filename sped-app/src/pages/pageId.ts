/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
// Page id rules. Keep in sync with server/pageId.js; both are tested against
// shared/pageIdCases.json (see "Pages, ids and routing" in DESIGN.md).

export const MAX_SEGMENT_LENGTH = 64;
export const MAX_PAGE_ID_LENGTH = 200;

const SEGMENT_REGEX = /^[a-z0-9][a-z0-9_-]*$/;

// Reserved on Windows (with any extension, so "nul.json" is invalid too).
const WINDOWS_DEVICE_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/;

// Names of our own files and folders next to the pages (checked for the first segment only).
const RESERVED_TOP_LEVEL = new Set(['uploads', 'assets', 'api', 'sped', 'app-mode', 'index', 'favicon']);

// A page id is a relative file path without `.json`, e.g. `business_reports/2026/q1`.
export function isValidPageId(id: unknown): id is string {
    if (typeof id !== 'string' || id.length === 0 || id.length > MAX_PAGE_ID_LENGTH) return false;
    const segments = id.split('/');
    if (RESERVED_TOP_LEVEL.has(segments[0])) return false;
    return segments.every(
        (segment) =>
            segment.length <= MAX_SEGMENT_LENGTH && SEGMENT_REGEX.test(segment) && !WINDOWS_DEVICE_NAMES.test(segment),
    );
}
