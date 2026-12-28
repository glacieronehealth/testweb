/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Image.scss';
import './ImageEditing.scss';
import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { observer } from 'mobx-react-lite';
import { useContentStore } from '../stores/StoreContext.ts';
import { assetUrl, defaultAlt } from '../assets/assetLogic.ts';
import type { Asset } from '../interfaces/Asset.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { stringProp } from '../interfaces/TreeNode.ts';
import AssetBrowser from './AssetBrowser.tsx';

// Choose the image, its alternative text and its caption. Changes are saved or cancelled with the edit.
const ImageEditing = observer(({ node }: NodeComponentProps) => {
    const contentStore = useContentStore();
    const [browsing, setBrowsing] = useState(false);
    const src = stringProp(node, 'src');

    const choose = (asset: Asset) => {
        contentStore.updateNodeProps(node.id, { src: asset.path, alt: defaultAlt(asset) });
        setBrowsing(false);
    };

    const change = (key: 'alt' | 'caption') => (event: ChangeEvent<HTMLInputElement>) => {
        contentStore.updateNodeProps(node.id, { [key]: event.target.value });
    };

    return (
        <div className="imageEditing">
            {src ? (
                <img className="imageEditingPreview" src={assetUrl(src)} alt={stringProp(node, 'alt')} />
            ) : (
                <div className="imageNode imageNode--empty">No image selected</div>
            )}
            <button type="button" className="imageEditingChoose" onClick={() => { setBrowsing(true); }}>
                {src ? 'Change image' : 'Choose image'}
            </button>
            {browsing && (
                <AssetBrowser
                    kind="image"
                    onSelect={choose}
                    onClose={() => { setBrowsing(false); }}
                />
            )}
            <label className="imageEditingField">
                <span>Alternative text</span>
                <input type="text" value={stringProp(node, 'alt')} onChange={change('alt')} />
            </label>
            <label className="imageEditingField">
                <span>Caption</span>
                <input type="text" value={stringProp(node, 'caption')} onChange={change('caption')} />
            </label>
        </div>
    );
});

export default ImageEditing;
