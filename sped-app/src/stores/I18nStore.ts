/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { makeAutoObservable, runInAction } from 'mobx';
import type { BundleRepository, BundleWriter, TranslationBundle } from '../interfaces/TranslationBundle.ts';
import { HttpBundleRepository } from '../adapters/HttpBundleRepository.ts';
import { HttpBundleWriter } from '../adapters/HttpBundleWriter.ts';
import { isValidBundleId } from '../pages/bundleId.ts';

// The translation set of the current page: entries (code → pageId); empty = no translations.
// The editing UI reads and saves bundles through this store, so it never touches the adapters.
export class I18nStore {
    entries: TranslationBundle = {};
    saving = false;
    saveError: string | null = null;

    private readonly repository: BundleRepository;
    private readonly writer: BundleWriter;
    // The current page's `translationBundle` pointer (unknown on purpose: it is page content).
    private readonly pointer: () => unknown;

    constructor(
        repository: BundleRepository = new HttpBundleRepository(),
        writer: BundleWriter = new HttpBundleWriter(),
        pointer: () => unknown = () => undefined,
    ) {
        this.repository = repository;
        this.writer = writer;
        this.pointer = pointer;
        makeAutoObservable<I18nStore, 'repository' | 'writer' | 'pointer'>(this, { repository: false, writer: false, pointer: false });
    }

    loadBundle(bundleId: string): Promise<TranslationBundle> {
        return this.repository.loadBundle(bundleId);
    }

    listBundles(): Promise<string[]> {
        return this.repository.listBundles();
    }

    // Resolves the set: the page's `translationBundle` pointer → the bundle's entries.
    async resolve() {
        const bundleId = this.pointer();
        if (!bundleId || !isValidBundleId(bundleId)) {
            runInAction(() => {
                this.entries = {};
            });
            return;
        }
        const entries = await this.repository.loadBundle(bundleId);
        runInAction(() => {
            this.entries = entries;
        });
    }

    // Re-resolves the set; the name used by the editing UI after a save (see DESIGN.md).
    refresh(): Promise<void> {
        return this.resolve();
    }

    // Saves the bundle (the server upserts). Resolves to whether it was saved (see `saveError` otherwise).
    async saveBundle(bundleId: string, entries: TranslationBundle): Promise<boolean> {
        this.saving = true;
        this.saveError = null;
        try {
            await this.writer.saveBundle(bundleId, entries);
            runInAction(() => {
                this.saving = false;
            });
            return true;
        } catch (err) {
            runInAction(() => {
                this.saveError = err instanceof Error ? err.message : 'The translation bundle could not be saved';
                this.saving = false;
            });
            return false;
        }
    }
}
