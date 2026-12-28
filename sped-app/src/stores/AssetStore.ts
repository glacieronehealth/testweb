/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { makeAutoObservable, runInAction } from 'mobx';
import type { Asset, AssetMeta, AssetRepository } from '../interfaces/Asset.ts';
import { HttpAssetRepository } from '../adapters/HttpAssetRepository.ts';

// The asset library as seen by the editor (dev mode only; production never loads it).
export class AssetStore {
  assets: Asset[] = [];
  loading = false;
  uploading = false;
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

  // Resolves to the stored asset, or null (see `error`) if the upload failed.
  async upload(file: File, meta: AssetMeta): Promise<Asset | null> {
    this.uploading = true;
    this.error = null;
    try {
      const asset = await this.repository.uploadAsset(file, meta);
      runInAction(() => {
        this.assets = [asset, ...this.assets];
        this.uploading = false;
      });
      return asset;
    } catch (err) {
      runInAction(() => {
        this.error = err instanceof Error ? err.message : 'The upload failed';
        this.uploading = false;
      });
      return null;
    }
  }
}
