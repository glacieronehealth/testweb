/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Video.scss';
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

// Choose the video and an optional caption. The video itself is visible in the page behind the dialog.
// Changes are saved or cancelled with the edit.
const VideoEditing = observer(({ node }: NodeComponentProps) => {
    const contentStore = useContentStore();
    const [browsing, setBrowsing] = useState(false);
    const src = stringProp(node, 'src');

    const choose = (asset: Asset) => {
        contentStore.updateNodeProps(node.id, { src: asset.path });
        setBrowsing(false);
    };

    const changeCaption = (event: ChangeEvent<HTMLInputElement>) => {
        contentStore.updateNodeProps(node.id, { caption: event.target.value });
    };

    return (
        <div className="imageEditing">
            <div className="videoNode videoNode--empty">
                {src ? documentLabel(src, '') : 'No video selected'}
            </div>
            <button type="button" className="imageEditingChoose" onClick={() => { setBrowsing(true); }}>
                {src ? 'Change video' : 'Choose video'}
            </button>
            {browsing && (
                <AssetBrowser
                    kind="video"
                    onSelect={choose}
                    onClose={() => { setBrowsing(false); }}
                />
            )}
            <label className="imageEditingField">
                <span>Caption (optional, also the accessible name)</span>
                <input type="text" value={stringProp(node, 'caption')} onChange={changeCaption} />
            </label>
        </div>
    );
});

export default VideoEditing;
