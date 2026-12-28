/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './AssetUpload.scss';
import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { acceptFor, parseKeywords, uploadProblem } from '../assets/assetLogic.ts';
import type { Asset, AssetKind } from '../interfaces/Asset.ts';

interface AssetUploadProps {
    kind: AssetKind;
    onUploaded: (asset: Asset) => void;
    onCancel: () => void;
}

// Upload form: the chosen file plus the descriptive data that is stored in its sidecar.
const AssetUpload = observer(({ kind, onUploaded, onCancel }: AssetUploadProps) => {
    const { assetStore } = useStores();
    const [file, setFile] = useState<File | null>(null);
    const [title, setTitle] = useState('');
    const [alt, setAlt] = useState('');
    const [description, setDescription] = useState('');
    const [keywords, setKeywords] = useState('');

    const problem = file ? uploadProblem(file, kind) : null;

    const submit = (event: SyntheticEvent) => {
        event.preventDefault();
        if (!file || problem) return;
        void assetStore.upload(file, { title, alt, description, keywords: parseKeywords(keywords) }).then((asset) => {
            if (asset) onUploaded(asset);
        });
    };

    return (
        <form className="assetUpload" onSubmit={submit}>
            <label>
                <span>File</span>
                <input
                    type="file"
                    accept={acceptFor(kind)}
                    onChange={(event) => { setFile(event.target.files?.[0] ?? null); }}
                />
            </label>
            {problem && <span className="saveError" role="alert">{problem}</span>}
            <label>
                <span>Title</span>
                <input type="text" value={title} onChange={(event) => { setTitle(event.target.value); }} />
            </label>
            {kind === 'image' && (
                <label>
                    <span>Alternative text</span>
                    <input type="text" value={alt} onChange={(event) => { setAlt(event.target.value); }} />
                </label>
            )}
            <label>
                <span>Description</span>
                <textarea rows={2} value={description} onChange={(event) => { setDescription(event.target.value); }} />
            </label>
            <label>
                <span>Keywords (comma separated)</span>
                <input type="text" value={keywords} onChange={(event) => { setKeywords(event.target.value); }} />
            </label>
            {assetStore.error && <span className="saveError" role="alert">Upload failed: {assetStore.error}</span>}
            <div className="assetUploadButtons">
                <button type="submit" disabled={!file || problem !== null || assetStore.uploading}>
                    {assetStore.uploading ? 'Uploading…' : 'Upload'}
                </button>
                <button type="button" onClick={onCancel}>Cancel</button>
            </div>
        </form>
    );
});

export default AssetUpload;
