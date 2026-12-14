export type AssetKind = 'image' | 'video' | 'document';

// A file of the asset library. `path` is relative to the site root (e.g. "uploads/2026/12/photo.jpg").
export interface Asset {
    path: string;
    filename: string;
    kind: AssetKind;
    year: string;
    month: string;
    title?: string;
    alt?: string;
    description?: string;
    keywords?: string[];
}

export interface AssetRepository {
    listAssets(): Promise<Asset[]>;
}
