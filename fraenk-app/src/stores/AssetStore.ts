import { makeAutoObservable, runInAction } from 'mobx';
import type { Asset, AssetRepository } from '../interfaces/Asset.ts';
import { HttpAssetRepository } from '../adapters/HttpAssetRepository.ts';

// The asset library as seen by the editor (dev mode only; production never loads it).
export class AssetStore {
  assets: Asset[] = [];
  loading = false;
  error: string | null = null;

  private readonly repository: AssetRepository;

  constructor(repository: AssetRepository = new HttpAssetRepository()) {
    this.repository = repository;
    makeAutoObservable<AssetStore, 'repository'>(this, { repository: false });
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const assets = await this.repository.listAssets();
      runInAction(() => {
        this.assets = assets;
        this.loading = false;
      });
    } catch (err) {
      runInAction(() => {
        this.error = err instanceof Error ? err.message : 'The assets could not be loaded';
        this.loading = false;
      });
    }
  }
}
