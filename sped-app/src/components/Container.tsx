/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Container.scss';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import AddNode from './AddNode.tsx';
import NodeFrame from './NodeFrame.tsx';
import NodeRenderer from './NodeRenderer.tsx';

// A node that stacks other nodes vertically (sections and panel cells), with a control to add more.
const Container = observer(({ node }: NodeComponentProps) => {
    const { modeStore } = useStores();

    return (
        <NodeFrame node={node} container>
            <div className="containerBody">
                {node.children?.map((child) => <NodeRenderer key={child.id} node={child} />)}
                {!modeStore.isProduction() && <AddNode parent={node} />}
            </div>
        </NodeFrame>
    );
});

export default Container;
