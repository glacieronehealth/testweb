/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import cases from '../../../shared/bundleIdCases.json';
import { BUNDLE_ID_SUFFIX, isValidBundleId } from './bundleId.ts';

describe('isValidBundleId', () => {
    it('accepts the shared valid cases', () => {
        for (const id of cases.valid) expect(isValidBundleId(id), id).toBe(true);
    });

    it('rejects the shared invalid cases', () => {
        for (const id of cases.invalid) expect(isValidBundleId(id), id).toBe(false);
    });

    it('rejects non-strings and base ids longer than a page id may be', () => {
        expect(isValidBundleId(undefined)).toBe(false);
        expect(isValidBundleId(5)).toBe(false);
        const longestBase = 'a/'.repeat(99) + 'aa'; // 200 characters, a valid page id
        expect(isValidBundleId(longestBase + BUNDLE_ID_SUFFIX)).toBe(true);
        expect(isValidBundleId(longestBase + 'a' + BUNDLE_ID_SUFFIX)).toBe(false);
    });
});
