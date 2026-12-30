/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { makeAutoObservable, runInAction } from 'mobx';
import type { BundleRepository, TranslationBundle } from '../interfaces/TranslationBundle.ts';
import { HttpBundleRepository } from '../adapters/HttpBundleRepository.ts';
import { isValidBundleId } from '../pages/bundleId.ts';

// The translation set of the current page: entries (code → pageId); empty = no translations.
export class I18nStore {
    entries: TranslationBundle = {};

    private readonly repository: BundleRepository;
    // The current page's `translationBundle` pointer (unknown on purpose: it is page content).
    private readonly pointer: () => unknown;

    constructor(
        repository: BundleRepository = new HttpBundleRepository(),
        pointer: () => unknown = () => undefined,
    ) {
        this.repository = repository;
        this.pointer = pointer;
        makeAutoObservable<I18nStore, 'repository' | 'pointer'>(this, { repository: false, pointer: false });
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
}
