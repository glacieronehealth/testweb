/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { NodeType, TreeNode } from '../interfaces/TreeNode.ts';
import { newId } from '../utils/newId.ts';
import { DEFAULT_COLUMNS, DEFAULT_ROWS, applyPanelLayout } from './panelLayout.ts';
import { canHaveChildren } from './treeOperations.ts';

// Type-specific setup of a freshly created node; types not listed need none.
const INITIALIZERS: Partial<Record<NodeType, (node: TreeNode) => void>> = {
    text: (node) => { node.props = { value: '<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>' }; },
    image: (node) => { node.props = { src: '' }; },
    document: (node) => { node.props = { src: '' }; },
    video: (node) => { node.props = { src: '' }; },
    menu: (node) => { node.props = { items: [] }; },
    panel: (node) => { applyPanelLayout(node, DEFAULT_COLUMNS, DEFAULT_ROWS); },
};

export function createNode(type: NodeType): TreeNode {
    const node: TreeNode = { id: newId(), type };
    if (canHaveChildren(node)) node.children = [];
    INITIALIZERS[type]?.(node);
    return node;
}
