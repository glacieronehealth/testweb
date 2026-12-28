/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Document.scss';
import { lazy } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { assetUrl, documentLabel } from '../assets/assetLogic.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { stringProp } from '../interfaces/TreeNode.ts';
import NodeFrame from './NodeFrame.tsx';
import { FileText } from './icons.ts';

// Loaded on demand: the editor and the asset browser are only needed in dev mode.
const DocumentEditing = lazy(() => import('./DocumentEditing.tsx'));

// A link to a document asset (PDF). It deliberately has no `download` attribute: the browser
// decides (new tab, external program, or its own download prompt), the page never embeds the file.
const Document = observer(({ node }: NodeComponentProps) => {
    const { modeStore } = useStores();
    const src = stringProp(node, 'src');

    return (
        <NodeFrame node={node} editor={<DocumentEditing node={node} />}>
            {src ? (
                <p className="documentNode">
                    <a href={assetUrl(src)} target="_blank" rel="noopener noreferrer">
                        <FileText size={18} aria-hidden="true" /> {documentLabel(src, stringProp(node, 'label'))}
                    </a>
                </p>
            ) : (
                !modeStore.isProduction() && <div className="documentNode documentNode--empty">No document selected</div>
            )}
        </NodeFrame>
    );
});

export default Document;
