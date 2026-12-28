/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { Asset, AssetKind } from '../interfaces/Asset.ts';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Mirrors the allow-list of the server (assetStore.js), which is the authority; this only gives early feedback.
const EXTENSIONS: Record<AssetKind, string[]> = {
    image: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.svg'],
    video: ['.mp4', '.webm', '.mpeg'],
    document: ['.pdf'],
};

const extensionOf = (filename: string) => filename.slice(filename.lastIndexOf('.')).toLowerCase();

// Value for the `accept` attribute of a file input.
export function acceptFor(kind: AssetKind): string {
    return EXTENSIONS[kind].join(',');
}

// Why a file cannot be uploaded as `kind`, or null if it can.
export function uploadProblem(file: { name: string; size: number }, kind: AssetKind): string | null {
    if (!file.name.includes('.') || !EXTENSIONS[kind].includes(extensionOf(file.name))) {
        return `Allowed file types: ${EXTENSIONS[kind].join(', ')}`;
    }
    if (file.size > MAX_UPLOAD_BYTES) return 'The file is larger than 10 MB';
    return null;
}

// "a, b ,,c" -> ["a", "b", "c"]
export function parseKeywords(text: string): string[] {
    return text.split(',').map((word) => word.trim()).filter(Boolean);
}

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

// Link text of a document node: the chosen label, or the file name of the asset.
export function documentLabel(src: string, label: string): string {
    const custom = label.trim();
    return custom || src.slice(src.lastIndexOf('/') + 1);
}

// Text for `alt` when an asset is chosen: the most specific description available.
export function defaultAlt(asset: Asset): string {
    return asset.alt ?? asset.description ?? asset.title ?? '';
}
