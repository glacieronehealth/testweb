import { describe, expect, it } from 'vitest';
import type { Asset, AssetRepository } from '../interfaces/Asset.ts';
import { AssetStore } from './AssetStore.ts';

const sample: Asset = { path: 'uploads/2026/12/a.jpg', filename: 'a.jpg', kind: 'image', year: '2026', month: '12' };

describe('AssetStore', () => {
    it('loads the assets from the repository', async () => {
        const repository: AssetRepository = { listAssets: () => Promise.resolve([sample]) };
        const store = new AssetStore(repository);
        await store.load();
        expect(store.assets).toEqual([sample]);
        expect(store.loading).toBe(false);
        expect(store.error).toBeNull();
    });

    it('reports a failed load and keeps the previous list', async () => {
        const store = new AssetStore({ listAssets: () => Promise.reject(new Error('offline')) });
        store.assets = [sample];
        await store.load();
        expect(store.error).toBe('offline');
        expect(store.assets).toEqual([sample]);
    });
});
