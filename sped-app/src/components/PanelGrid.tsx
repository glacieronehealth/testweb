/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Panel.scss';
import type { CSSProperties } from 'react';
import { observer } from 'mobx-react-lite';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { panelColumns } from '../tree/panelLayout.ts';
import NodeRenderer from './NodeRenderer.tsx';

// The cells of a panel, laid out by the column ratios (e.g. 1:4:1) of the node.
// On narrow screens the columns are stacked (see Panel.scss).
const PanelGrid = observer(({ node }: NodeComponentProps) => {
    const style = {
        '--panel-columns': panelColumns(node).map((ratio) => `minmax(0, ${String(ratio)}fr)`).join(' '),
    } as CSSProperties;

    return (
        <div className="panelGrid" style={style}>
            {node.children?.map((cell) => <NodeRenderer key={cell.id} node={cell} />)}
        </div>
    );
});

export default PanelGrid;
