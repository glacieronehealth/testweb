/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import type { Asset, AssetRepository } from '../interfaces/Asset.ts';
import { AssetStore } from './AssetStore.ts';

const repo = (overrides: Partial<AssetRepository>): AssetRepository => ({
    listAssets: () => Promise.resolve([]),
    uploadAsset: () => Promise.reject(new Error('not expected')),
    ...overrides,
});

const sample: Asset = { path: 'uploads/2026/12/a.jpg', filename: 'a.jpg', kind: 'image', year: '2026', month: '12' };

describe('AssetStore', () => {
    it('loads the assets from the repository', async () => {
        const repository = repo({ listAssets: () => Promise.resolve([sample]) });
        const store = new AssetStore(repository);
        await store.load();
        expect(store.assets).toEqual([sample]);
        expect(store.loading).toBe(false);
        expect(store.error).toBeNull();
    });

    it('reports a failed load and keeps the previous list', async () => {
        const store = new AssetStore(repo({ listAssets: () => Promise.reject(new Error('offline')) }));
        store.assets = [sample];
        await store.load();
        expect(store.error).toBe('offline');
        expect(store.assets).toEqual([sample]);
    });

    it('puts an uploaded asset first in the list', async () => {
        const uploaded: Asset = { ...sample, path: 'uploads/2026/12/b.jpg', filename: 'b.jpg' };
        const store = new AssetStore(repo({ uploadAsset: () => Promise.resolve(uploaded) }));
        store.assets = [sample];
        expect(await store.upload(new File(['x'], 'b.jpg'), {})).toEqual(uploaded);
        expect(store.assets).toEqual([uploaded, sample]);
        expect(store.uploading).toBe(false);
    });

    it('reports a failed upload and returns null', async () => {
        const store = new AssetStore(repo({ uploadAsset: () => Promise.reject(new Error('File already exists')) }));
        expect(await store.upload(new File(['x'], 'b.jpg'), {})).toBeNull();
        expect(store.error).toBe('File already exists');
    });
});
