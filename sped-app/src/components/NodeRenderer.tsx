/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { createElement } from 'react';
import { observer } from 'mobx-react-lite';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { componentFor } from './nodeRegistry.ts';

// Renders any node through its registered component. Types without a component yet
// (e.g. list) render their children directly.
const NodeRenderer = observer(({ node }: NodeComponentProps) => {
    const component = componentFor(node.type);
    if (component) return createElement(component, { node });
    return <>{node.children?.map((child) => <NodeRenderer key={child.id} node={child} />)}</>;
});

export default NodeRenderer;
