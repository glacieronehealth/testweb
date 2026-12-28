/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Document.scss';
import './ImageEditing.scss';
import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { observer } from 'mobx-react-lite';
import { useContentStore } from '../stores/StoreContext.ts';
import { documentLabel } from '../assets/assetLogic.ts';
import type { Asset } from '../interfaces/Asset.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { stringProp } from '../interfaces/TreeNode.ts';
import AssetBrowser from './AssetBrowser.tsx';

// Choose the document and, optionally, the link text (default: the file name).
// Changes are saved or cancelled with the edit.
const DocumentEditing = observer(({ node }: NodeComponentProps) => {
    const contentStore = useContentStore();
    const [browsing, setBrowsing] = useState(false);
    const src = stringProp(node, 'src');

    const choose = (asset: Asset) => {
        contentStore.updateNodeProps(node.id, { src: asset.path });
        setBrowsing(false);
    };

    const changeLabel = (event: ChangeEvent<HTMLInputElement>) => {
        contentStore.updateNodeProps(node.id, { label: event.target.value });
    };

    return (
        <div className="imageEditing">
            <div className="documentNode documentNode--empty">
                {src ? documentLabel(src, stringProp(node, 'label')) : 'No document selected'}
            </div>
            <button type="button" className="imageEditingChoose" onClick={() => { setBrowsing(true); }}>
                {src ? 'Change document' : 'Choose document'}
            </button>
            {browsing && (
                <AssetBrowser
                    kind="document"
                    onSelect={choose}
                    onClose={() => { setBrowsing(false); }}
                />
            )}
            <label className="imageEditingField">
                <span>Link text (optional, default: file name)</span>
                <input type="text" value={stringProp(node, 'label')} onChange={changeLabel} />
            </label>
        </div>
    );
});

export default DocumentEditing;
