/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { Asset, AssetMeta, AssetRepository } from '../interfaces/Asset.ts';

async function failure(res: Response): Promise<Error> {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    return new Error(body?.error ?? `HTTP ${String(res.status)}`);
}

export class HttpAssetRepository implements AssetRepository {
    async listAssets(): Promise<Asset[]> {
        const res = await fetch('api/assets');
        if (!res.ok) throw await failure(res);
        return (await res.json()) as Asset[];
    }

    async uploadAsset(file: File, meta: AssetMeta): Promise<Asset> {
        const params = new URLSearchParams({ name: file.name });
        if (meta.title) params.set('title', meta.title);
        if (meta.alt) params.set('alt', meta.alt);
        if (meta.description) params.set('description', meta.description);
        if (meta.keywords?.length) params.set('keywords', meta.keywords.join(','));
        const res = await fetch(`api/upload?${params.toString()}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: file,
        });
        if (!res.ok) throw await failure(res);
        return (await res.json()) as Asset;
    }
}
