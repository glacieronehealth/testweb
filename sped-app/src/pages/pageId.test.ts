/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import cases from '../../../shared/pageIdCases.json';
import { isValidPageId, MAX_PAGE_ID_LENGTH } from './pageId.ts';

describe('isValidPageId', () => {
    it('accepts the shared valid cases', () => {
        for (const id of [...cases.valid, cases.longestValidSegment]) expect(isValidPageId(id), id).toBe(true);
    });

    it('rejects the shared invalid cases', () => {
        for (const id of cases.invalid) expect(isValidPageId(id), id).toBe(false);
    });

    it('rejects non-strings and too long ids', () => {
        expect(isValidPageId(undefined)).toBe(false);
        expect(isValidPageId(5)).toBe(false);
        expect(isValidPageId(Array<string>(MAX_PAGE_ID_LENGTH).fill('a').join('/'))).toBe(false);
    });
});
