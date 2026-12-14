import type { Asset, AssetRepository } from '../interfaces/Asset.ts';

export class HttpAssetRepository implements AssetRepository {
    async listAssets(): Promise<Asset[]> {
        const res = await fetch('/api/assets');
        if (!res.ok) {
            const body = (await res.json().catch(() => null)) as { error?: string } | null;
            throw new Error(body?.error ?? `HTTP ${String(res.status)}`);
        }
        return (await res.json()) as Asset[];
    }
}
