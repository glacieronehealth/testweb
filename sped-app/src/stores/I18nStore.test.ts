/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import type { BundleRepository, BundleWriter, TranslationBundle } from '../interfaces/TranslationBundle.ts';
import { I18nStore } from './I18nStore.ts';

class FakeBundleRepository implements BundleRepository {
    bundles: Record<string, TranslationBundle> = {};
    calls: string[] = [];

    loadBundle(bundleId: string): Promise<TranslationBundle> {
        this.calls.push(bundleId);
        return Promise.resolve(this.bundles[bundleId] ?? {});
    }

    listBundles(): Promise<string[]> {
        return Promise.resolve(Object.keys(this.bundles));
    }
}

class FakeBundleWriter implements BundleWriter {
    saved: { id: string; entries: TranslationBundle }[] = [];
    fail = false;

    saveBundle(bundleId: string, entries: TranslationBundle): Promise<void> {
        if (this.fail) return Promise.reject(new Error('the server refuses'));
        this.saved.push({ id: bundleId, entries });
        return Promise.resolve();
    }
}

describe('I18nStore', () => {
    const set = { en: 'pages/about', de: 'pages_de/about' };

    it('resolves the bundle the pointer names', async () => {
        const repository = new FakeBundleRepository();
        repository.bundles['pages/about.i18n'] = set;
        const store = new I18nStore(repository, new FakeBundleWriter(), () => 'pages/about.i18n');
        await store.resolve();
        expect(store.entries).toEqual(set);
        expect(repository.calls).toEqual(['pages/about.i18n']);
    });

    it('stays empty without a pointer or when it names no bundle', async () => {
        const repository = new FakeBundleRepository();
        for (const pointer of [() => undefined, () => 'pages/about', () => 5]) {
            const store = new I18nStore(repository, new FakeBundleWriter(), pointer);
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
        const store = new I18nStore(repository, new FakeBundleWriter(), () => pointer);
        await store.resolve();
        expect(Object.keys(store.entries)).toEqual(['en', 'de']);
        pointer = 'b.i18n';
        await store.refresh();
        expect(store.entries).toEqual(set);
    });

    it('saves bundles through the writer', async () => {
        const writer = new FakeBundleWriter();
        const store = new I18nStore(new FakeBundleRepository(), writer);
        await expect(store.saveBundle('a.i18n', set)).resolves.toBe(true);
        expect(writer.saved).toEqual([{ id: 'a.i18n', entries: set }]);
        expect(store.saving).toBe(false);
    });

    it('keeps the server message when saving fails', async () => {
        const writer = new FakeBundleWriter();
        writer.fail = true;
        const store = new I18nStore(new FakeBundleRepository(), writer);
        await expect(store.saveBundle('a.i18n', set)).resolves.toBe(false);
        expect(writer.saved).toEqual([]);
        expect(store.saving).toBe(false);
        expect(store.saveError).toBe('the server refuses');
    });
});
