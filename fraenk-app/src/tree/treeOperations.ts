import type { MoveKind, NodeType, TreeNode } from '../interfaces/TreeNode.ts';

// Pure operations on a content tree. They mutate the given tree in place (it is a MobX
// observable in the app) and return whether they changed anything; an invalid request
// leaves the tree untouched. The root node can be neither removed nor moved.

const CONTAINER_TYPES: readonly NodeType[] = ['section', 'list'];

export function canHaveChildren(node: TreeNode): boolean {
    return CONTAINER_TYPES.includes(node.type);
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

// A node may be adopted by a container that is neither the node itself nor inside its subtree.
function canAdopt(parent: TreeNode, node: TreeNode): boolean {
    return canHaveChildren(parent) && findNode(node, parent.id) === null;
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
    const parent = findParent(root, id);
    const siblings = parent?.children;
    const position = siblings?.findIndex((child) => child.id === id) ?? -1;
    if (!siblings || position < 0) return false;
    siblings.splice(position, 1);
    return true;
}

// `index` is the position among the new parent's children after the node has been taken out.
export function moveNode(root: TreeNode, id: string, newParentId: string, index: number): boolean {
    const node = findNode(root, id);
    const newParent = findNode(root, newParentId);
    if (!node || !newParent || node === root || !canAdopt(newParent, node)) return false;
    return removeNode(root, id) && insertChild(root, newParentId, node, index);
}

function siblingsOf(root: TreeNode, id: string): { parent: TreeNode; siblings: TreeNode[]; position: number } | null {
    const parent = findParent(root, id);
    const siblings = parent?.children;
    if (!parent || !siblings) return null;
    return { parent, siblings, position: siblings.findIndex((child) => child.id === id) };
}

interface MoveTarget {
    parentId: string;
    index: number;
}

// Where the node would end up for the given kind of move; null if that move is not possible.
function moveTarget(root: TreeNode, id: string, kind: MoveKind): MoveTarget | null {
    const found = siblingsOf(root, id);
    if (!found) return null;
    const { parent, siblings, position } = found;

    switch (kind) {
        case 'up':
            return position > 0 ? { parentId: parent.id, index: position - 1 } : null;
        case 'down':
            return position < siblings.length - 1 ? { parentId: parent.id, index: position + 1 } : null;
        case 'indent': {
            // Last child of the previous sibling, which must be a container.
            const previous = position > 0 ? siblings[position - 1] : undefined;
            return previous && canHaveChildren(previous)
                ? { parentId: previous.id, index: previous.children?.length ?? 0 }
                : null;
        }
        case 'outdent': {
            // Next sibling of the parent.
            const grandparent = findParent(root, parent.id);
            if (!grandparent) return null;
            const parentPosition = (grandparent.children ?? []).findIndex((child) => child.id === parent.id);
            return { parentId: grandparent.id, index: parentPosition + 1 };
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
