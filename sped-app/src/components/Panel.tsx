/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { lazy } from 'react';
import { observer } from 'mobx-react-lite';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import NodeFrame from './NodeFrame.tsx';
import PanelGrid from './PanelGrid.tsx';

// Loaded on demand: the settings are only needed in dev mode, never in production.
const PanelEditing = lazy(() => import('./PanelEditing.tsx'));

const Panel = observer(({ node }: NodeComponentProps) => (
    <NodeFrame node={node} container presentation="inline" editor={<PanelEditing node={node} />}>
        <PanelGrid node={node} />
    </NodeFrame>
));

export default Panel;
