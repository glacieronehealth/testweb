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
import { BUNDLE_ID_SUFFIX, isValidBundleId } from './bundleId.js';

const cases = JSON.parse(fs.readFileSync(new URL('../shared/bundleIdCases.json', import.meta.url), 'utf8'));

describe('isValidBundleId', () => {
  it('accepts the shared valid cases', () => {
    for (const id of cases.valid) assert.equal(isValidBundleId(id), true, id);
  });

  it('rejects the shared invalid cases', () => {
    for (const id of cases.invalid) assert.equal(isValidBundleId(id), false, id);
  });

  it('rejects non-strings and base ids longer than a page id may be', () => {
    assert.equal(isValidBundleId(undefined), false);
    assert.equal(isValidBundleId(5), false);
    const longestBase = 'a/'.repeat(99) + 'aa'; // 200 characters, a valid page id
    assert.equal(isValidBundleId(longestBase + BUNDLE_ID_SUFFIX), true);
    assert.equal(isValidBundleId(longestBase + 'a' + BUNDLE_ID_SUFFIX), false);
  });
});
