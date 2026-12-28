/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './AssetBrowser.scss';
import { useEffect, useMemo, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { assetFolders, assetUrl, filterAssets } from '../assets/assetLogic.ts';
import type { Asset, AssetKind } from '../interfaces/Asset.ts';
import AssetUpload from './AssetUpload.tsx';
import Modal from './Modal.tsx';
import pdfPlaceholder from '../assets/pdf-placeholder.svg';
import { Film } from './icons.ts';

interface AssetBrowserProps {
    // Only assets of this kind are offered.
    kind: AssetKind;
    onSelect: (asset: Asset) => void;
    onClose: () => void;
}

const ICON_SIZE = 40;

// Neutral generic icons; images show themselves.
const Thumbnail = ({ asset }: { asset: Asset }) => {
    if (asset.kind === 'image') return <img src={assetUrl(asset.path)} alt="" loading="lazy" />;
    if (asset.kind === 'video') return <Film size={ICON_SIZE} />;
    // Rendered via <img>, never inline (see DESIGN.md).
    return <img className="assetBrowserDocument" src={pdfPlaceholder} alt="" />;
};

// Searchable, folder-filterable list of the asset library (dev mode only).
const AssetBrowser = observer(({ kind, onSelect, onClose }: AssetBrowserProps) => {
    const { assetStore } = useStores();
    const [query, setQuery] = useState('');
    const [folder, setFolder] = useState('');
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        void assetStore.load();
    }, [assetStore]);

    const ofKind = useMemo(() => filterAssets(assetStore.assets, { kind }), [assetStore.assets, kind]);
    const folders = useMemo(() => assetFolders(ofKind), [ofKind]);
    const shown = useMemo(() => filterAssets(ofKind, { query, folder }), [ofKind, query, folder]);

    if (uploading) {
        return (
            <Modal title="Upload" onClose={() => { setUploading(false); }}>
                <div className="assetBrowser">
                    <AssetUpload kind={kind} onUploaded={onSelect} onCancel={() => { setUploading(false); }} />
                </div>
            </Modal>
        );
    }

    return (
        <Modal title="Choose from the library" onClose={onClose}>
        <div className="assetBrowser">
            <div className="assetBrowserBar">
                <input
                    type="search"
                    placeholder="Search name, description, keywords"
                    value={query}
                    onChange={(event) => { setQuery(event.target.value); }}
                />
                <select
                    aria-label="Folder"
                    value={folder}
                    onChange={(event) => { setFolder(event.target.value); }}
                >
                    <option value="">All folders</option>
                    {folders.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
                <button type="button" onClick={() => { setUploading(true); }}>Upload…</button>
                <button type="button" onClick={onClose}>Close</button>
            </div>
            {assetStore.error && <span className="saveError" role="alert">{assetStore.error}</span>}
            {assetStore.loading && <span>Loading…</span>}
            {!assetStore.loading && !assetStore.error && shown.length === 0 && <span>No matching files.</span>}
            <ul className="assetBrowserList">
                {shown.map((asset) => (
                    <li key={asset.path}>
                        <button type="button" className="assetBrowserItem" onClick={() => { onSelect(asset); }}>
                            <span className="assetBrowserThumb"><Thumbnail asset={asset} /></span>
                            <span className="assetBrowserName">{asset.title ?? asset.filename}</span>
                            {asset.description && <span className="assetBrowserDescription">{asset.description}</span>}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
        </Modal>
    );
});

export default AssetBrowser;
