/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
// Bundle id rules. Keep in sync with sped-app/src/pages/bundleId.ts; both are
// tested against shared/bundleIdCases.json (see "I18N / translations" in DESIGN.md).

import { isValidPageId } from './pageId.js';

export const BUNDLE_ID_SUFFIX = '.i18n';

/** A bundle id is a valid page id plus the `.i18n` suffix, e.g. `pages/about.i18n`. */
export function isValidBundleId(id) {
  if (typeof id !== 'string' || !id.endsWith(BUNDLE_ID_SUFFIX)) return false;
  return isValidPageId(id.slice(0, -BUNDLE_ID_SUFFIX.length));
}
