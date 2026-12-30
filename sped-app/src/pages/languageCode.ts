/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { LanguageCode } from '../interfaces/LanguageCode.ts';

export function isLanguageCode(value: unknown): value is LanguageCode {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as LanguageCode).code === "string" &&
    typeof (value as LanguageCode).name === "string" &&
    (value as LanguageCode).code.length > 1 &&
    (value as LanguageCode).name.length > 1
  );
}

export function isLanguageCodeArray(value: unknown): value is LanguageCode[] {
  return Array.isArray(value) && value.every(isLanguageCode);
}

