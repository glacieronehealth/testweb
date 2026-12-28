/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Video.scss';
import { lazy } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { assetUrl } from '../assets/assetLogic.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { stringProp } from '../interfaces/TreeNode.ts';
import NodeFrame from './NodeFrame.tsx';

// Loaded on demand: the editor and the asset browser are only needed in dev mode.
const VideoEditing = lazy(() => import('./VideoEditing.tsx'));

// A video asset with the browser's own controls. No autoplay, and only the metadata is
// preloaded, so a page with videos stays light.
const Video = observer(({ node }: NodeComponentProps) => {
    const { modeStore } = useStores();
    const src = stringProp(node, 'src');
    const caption = stringProp(node, 'caption');

    return (
        <NodeFrame node={node} editor={<VideoEditing node={node} />}>
            {src ? (
                <figure className="videoNode">
                    <video src={assetUrl(src)} controls playsInline preload="metadata" aria-label={caption || undefined} />
                    {caption && <figcaption>{caption}</figcaption>}
                </figure>
            ) : (
                !modeStore.isProduction() && <div className="videoNode videoNode--empty">No video selected</div>
            )}
        </NodeFrame>
    );
});

export default Video;
