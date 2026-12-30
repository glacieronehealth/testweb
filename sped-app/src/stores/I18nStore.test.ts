/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import type { BundleRepository, TranslationBundle } from '../interfaces/TranslationBundle.ts';
import { I18nStore } from './I18nStore.ts';

class FakeBundleRepository implements BundleRepository {
    bundles: Record<string, TranslationBundle> = {};
    calls: string[] = [];

    loadBundle(bundleId: string): Promise<TranslationBundle> {
        this.calls.push(bundleId);
        return Promise.resolve(this.bundles[bundleId] ?? {});
    }
}

describe('I18nStore', () => {
    const set = { en: 'pages/about', de: 'pages_de/about' };

    it('resolves the bundle the pointer names', async () => {
        const repository = new FakeBundleRepository();
        repository.bundles['pages/about.i18n'] = set;
        const store = new I18nStore(repository, () => 'pages/about.i18n');
        await store.resolve();
        expect(store.entries).toEqual(set);
        expect(repository.calls).toEqual(['pages/about.i18n']);
    });

    it('stays empty without a pointer or when it names no bundle', async () => {
        const repository = new FakeBundleRepository();
        for (const pointer of [() => undefined, () => 'pages/about', () => 5]) {
            const store = new I18nStore(repository, pointer);
            await store.resolve();
            expect(store.entries).toEqual({});
        }
        expect(repository.calls).toEqual([]);
    });

    it('re-reads the pointer on refresh', async () => {
        const repository = new FakeBundleRepository();
        repository.bundles['a.i18n'] = { en: 'a', de: 'a_de' };
        repository.bundles['b.i18n'] = set;
        let pointer: string | undefined = 'a.i18n';
        const store = new I18nStore(repository, () => pointer);
        await store.resolve();
        expect(Object.keys(store.entries)).toEqual(['en', 'de']);
        pointer = 'b.i18n';
        await store.refresh();
        expect(store.entries).toEqual(set);
    });
});
