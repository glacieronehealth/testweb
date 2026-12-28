/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { MoveKind, NodeType, TreeNode } from '../interfaces/TreeNode.ts';

// Pure operations on a content tree. They mutate the given tree in place (it is a MobX
// observable in the app) and return whether they changed anything; an invalid request
// leaves the tree untouched.

// Which child types each container type accepts. Types not listed cannot have children.
// Panel cells exist only inside panels and a panel contains nothing but cells.
const CHILD_RULES: Partial<Record<NodeType, (child: NodeType) => boolean>> = {
    section: (child) => child !== 'cell',
    cell: (child) => child !== 'cell',
    panel: (child) => child === 'cell',
};

export function canHaveChildren(node: TreeNode): boolean {
    return node.type in CHILD_RULES;
}

export function acceptsChild(parentType: NodeType, childType: NodeType): boolean {
    return CHILD_RULES[parentType]?.(childType) ?? false;
}

// Fixed nodes are part of the structure: the root and the cells of a panel
// can neither be removed nor moved.
export function isFixed(root: TreeNode, node: TreeNode): boolean {
    return node === root || node.type === 'cell';
}

export function findNode(root: TreeNode, id: string): TreeNode | null {
    if (root.id === id) return root;
    for (const child of root.children ?? []) {
        const found = findNode(child, id);
        if (found) return found;
    }
    return null;
}

export function findParent(root: TreeNode, id: string): TreeNode | null {
    for (const child of root.children ?? []) {
        if (child.id === id) return root;
        const found = findParent(child, id);
        if (found) return found;
    }
    return null;
}

// A node may be adopted by a parent that accepts its type and is neither the node itself
// nor inside its subtree.
function canAdopt(parent: TreeNode, node: TreeNode): boolean {
    return acceptsChild(parent.type, node.type) && findNode(node, parent.id) === null;
}

function clampIndex(index: number, length: number): number {
    return Math.min(Math.max(index, 0), length);
}

// Appends when `index` is omitted.
export function insertChild(root: TreeNode, parentId: string, node: TreeNode, index?: number): boolean {
    const parent = findNode(root, parentId);
    if (!parent || !canAdopt(parent, node)) return false;
    // Re-read after assigning: with a MobX observable, `??=` would yield the raw array, not the observable one.
    parent.children ??= [];
    const children = parent.children;
    children.splice(clampIndex(index ?? children.length, children.length), 0, node);
    return true;
}

export function removeNode(root: TreeNode, id: string): boolean {
    const node = findNode(root, id);
    if (!node || isFixed(root, node)) return false;
    const siblings = findParent(root, id)?.children;
    const position = siblings?.findIndex((child) => child.id === id) ?? -1;
    if (!siblings || position < 0) return false;
    siblings.splice(position, 1);
    return true;
}

// `index` is the position among the new parent's children after the node has been taken out.
export function moveNode(root: TreeNode, id: string, newParentId: string, index: number): boolean {
    const node = findNode(root, id);
    const newParent = findNode(root, newParentId);
    if (!node || !newParent || isFixed(root, node) || !canAdopt(newParent, node)) return false;
    return removeNode(root, id) && insertChild(root, newParentId, node, index);
}

interface MoveTarget {
    parentId: string;
    index: number;
}

// Where the node would end up for the given kind of move; null if that move is not possible.
function moveTarget(root: TreeNode, id: string, kind: MoveKind): MoveTarget | null {
    const node = findNode(root, id);
    const parent = findParent(root, id);
    const siblings = parent?.children;
    if (!node || !parent || !siblings || isFixed(root, node)) return null;
    const position = siblings.findIndex((child) => child.id === id);

    switch (kind) {
        case 'up':
            return position > 0 ? { parentId: parent.id, index: position - 1 } : null;
        case 'down':
            return position < siblings.length - 1 ? { parentId: parent.id, index: position + 1 } : null;
        case 'indent': {
            // Last child of the previous sibling, which must be able to take the node.
            const previous = position > 0 ? siblings[position - 1] : undefined;
            return previous && canAdopt(previous, node)
                ? { parentId: previous.id, index: previous.children?.length ?? 0 }
                : null;
        }
        case 'outdent': {
            // Next sibling of the nearest ancestor whose parent can take the node
            // (this skips e.g. the cell and the panel around a node inside a panel).
            let anchor = parent;
            let target = findParent(root, anchor.id);
            while (target && !canAdopt(target, node)) {
                anchor = target;
                target = findParent(root, anchor.id);
            }
            if (!target) return null;
            const anchorId = anchor.id;
            return { parentId: target.id, index: (target.children ?? []).findIndex((child) => child.id === anchorId) + 1 };
        }
    }
}

export function canMove(root: TreeNode, id: string, kind: MoveKind): boolean {
    return moveTarget(root, id, kind) !== null;
}

export function move(root: TreeNode, id: string, kind: MoveKind): boolean {
    const target = moveTarget(root, id, kind);
    return target !== null && moveNode(root, id, target.parentId, target.index);
}
