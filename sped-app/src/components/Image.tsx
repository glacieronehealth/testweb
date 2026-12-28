/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Image.scss';
import { lazy } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { assetUrl } from '../assets/assetLogic.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { stringProp } from '../interfaces/TreeNode.ts';
import NodeFrame from './NodeFrame.tsx';

// Loaded on demand: the editor and the asset browser are only needed in dev mode.
const ImageEditing = lazy(() => import('./ImageEditing.tsx'));

const Image = observer(({ node }: NodeComponentProps) => {
    const { modeStore } = useStores();
    const src = stringProp(node, 'src');
    const caption = stringProp(node, 'caption');

    return (
        <NodeFrame node={node} editor={<ImageEditing node={node} />}>
            {src ? (
                <figure className="imageNode">
                    <img src={assetUrl(src)} alt={stringProp(node, 'alt')} loading="lazy" />
                    {caption && <figcaption>{caption}</figcaption>}
                </figure>
            ) : (
                !modeStore.isProduction() && <div className="imageNode imageNode--empty">No image selected</div>
            )}
        </NodeFrame>
    );
});

export default Image;
