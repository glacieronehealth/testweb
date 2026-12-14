import type { Asset, AssetKind } from '../interfaces/Asset.ts';

export interface AssetFilter {
    kind?: AssetKind;
    // Case-insensitive; every word must match the filename, title, description, alt text or a keyword.
    query?: string;
    // "YYYY" or "YYYY/MM".
    folder?: string;
}

// Resolves a site-relative asset path against the base URL the site is served from.
export function assetUrl(path: string, baseUrl: string = import.meta.env.BASE_URL): string {
    return `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

function searchText(asset: Asset): string {
    return [asset.filename, asset.title, asset.alt, asset.description, ...(asset.keywords ?? [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
}

export function filterAssets(assets: Asset[], { kind, query, folder }: AssetFilter): Asset[] {
    const words = (query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    return assets.filter((asset) => {
        if (kind && asset.kind !== kind) return false;
        if (folder && !`${asset.year}/${asset.month}`.startsWith(folder)) return false;
        const text = searchText(asset);
        return words.every((word) => text.includes(word));
    });
}

// The "YYYY/MM" folders that contain assets, newest first.
export function assetFolders(assets: Asset[]): string[] {
    return [...new Set(assets.map((asset) => `${asset.year}/${asset.month}`))].sort().reverse();
}

// Text for `alt` when an asset is chosen: the most specific description available.
export function defaultAlt(asset: Asset): string {
    return asset.alt ?? asset.description ?? asset.title ?? '';
}
