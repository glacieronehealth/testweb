/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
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

// Descriptive data entered with an upload; stored in the sidecar.
export interface AssetMeta {
    title?: string;
    alt?: string;
    description?: string;
    keywords?: string[];
}

export interface AssetRepository {
    listAssets(): Promise<Asset[]>;
    // Rejects with the server's message, e.g. if the file already exists.
    uploadAsset(file: File, meta: AssetMeta): Promise<Asset>;
}
