/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */

// All node types the content model knows, in the order they are offered to the user.
// `cell` only exists inside a `panel` and is created by it, never by the user.
export const NODE_TYPES = ['section', 'text', 'image', 'document', 'video', 'menu', 'langselect', 'panel', 'cell'] as const;

export type NodeType = (typeof NODE_TYPES)[number];

// Moves within the tree: swap with a sibling, move into the previous sibling, or out of the parent.
export type MoveKind = 'up' | 'down' | 'indent' | 'outdent';

export interface TreeNode {
  id: string;
  type: NodeType;
  props?: Record<string, unknown>;
  children?: TreeNode[];
}

export function valueOf(node: TreeNode): string {
  const value = node.props?.value;
  return typeof value === 'string' ? value : "";
}


export function stringProp(node: TreeNode, key: string): string {
  const value = node.props?.[key];
  return typeof value === 'string' ? value : "";
}
