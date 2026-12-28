/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { isValidPageId, MAX_PAGE_ID_LENGTH } from './pageId.js';

const cases = JSON.parse(fs.readFileSync(new URL('../shared/pageIdCases.json', import.meta.url), 'utf8'));

describe('isValidPageId', () => {
  it('accepts the shared valid cases', () => {
    for (const id of [...cases.valid, cases.longestValidSegment]) assert.equal(isValidPageId(id), true, id);
  });

  it('rejects the shared invalid cases', () => {
    for (const id of cases.invalid) assert.equal(isValidPageId(id), false, id);
  });

  it('rejects non-strings and too long ids', () => {
    assert.equal(isValidPageId(undefined), false);
    assert.equal(isValidPageId(5), false);
    assert.equal(isValidPageId(Array(MAX_PAGE_ID_LENGTH).fill('a').join('/')), false);
  });
});
