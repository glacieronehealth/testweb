import { describe, expect, it } from 'vitest';
import type { NodeType, TreeNode } from '../interfaces/TreeNode.ts';
import {
    canHaveChildren, canMove, findNode, findParent, insertChild, move, moveNode, removeNode,
} from './treeOperations.ts';

function node(id: string, type: NodeType = 'text', children?: TreeNode[]): TreeNode {
    return children ? { id, type, children } : { id, type };
}

// root
// ├── a (text)
// ├── s1 (section)
// │   ├── b (text)
// │   └── c (text)
// └── s2 (section, empty)
function sampleTree(): TreeNode {
    return node('root', 'section', [
        node('a'),
        node('s1', 'section', [node('b'), node('c')]),
        node('s2', 'section', []),
    ]);
}

function idsOf(parent: TreeNode | null): string[] {
    return (parent?.children ?? []).map((child) => child.id);
}

describe('lookup', () => {
    it('finds nodes and parents at any depth', () => {
        const root = sampleTree();
        expect(findNode(root, 'c')?.id).toBe('c');
        expect(findParent(root, 'c')?.id).toBe('s1');
        expect(findNode(root, 'missing')).toBeNull();
        expect(findParent(root, 'root')).toBeNull();
    });

    it('knows which types are containers', () => {
        expect(canHaveChildren(node('x', 'section'))).toBe(true);
        expect(canHaveChildren(node('x', 'text'))).toBe(false);
    });
});

describe('insertChild', () => {
    it('appends by default and inserts at an index', () => {
        const root = sampleTree();
        expect(insertChild(root, 's1', node('d'))).toBe(true);
        expect(insertChild(root, 's1', node('e'), 0)).toBe(true);
        expect(idsOf(findNode(root, 's1'))).toEqual(['e', 'b', 'c', 'd']);
    });

    it('clamps out-of-range indices', () => {
        const root = sampleTree();
        insertChild(root, 's1', node('d'), 99);
        insertChild(root, 's1', node('e'), -5);
        expect(idsOf(findNode(root, 's1'))).toEqual(['e', 'b', 'c', 'd']);
    });

    it('creates the child list of a container that has none', () => {
        const root = node('root', 'section', [node('empty', 'section')]);
        expect(insertChild(root, 'empty', node('d'))).toBe(true);
        expect(idsOf(findNode(root, 'empty'))).toEqual(['d']);
    });

    it('refuses unknown parents and non-container parents', () => {
        const root = sampleTree();
        expect(insertChild(root, 'missing', node('d'))).toBe(false);
        expect(insertChild(root, 'a', node('d'))).toBe(false);
        expect(findNode(root, 'a')?.children).toBeUndefined();
    });
});

describe('removeNode', () => {
    it('removes a nested node', () => {
        const root = sampleTree();
        expect(removeNode(root, 'b')).toBe(true);
        expect(idsOf(findNode(root, 's1'))).toEqual(['c']);
    });

    it('refuses the root and unknown ids', () => {
        const root = sampleTree();
        expect(removeNode(root, 'root')).toBe(false);
        expect(removeNode(root, 'missing')).toBe(false);
    });
});

describe('moveNode', () => {
    it('moves a node into another container at an index', () => {
        const root = sampleTree();
        expect(moveNode(root, 'a', 's1', 1)).toBe(true);
        expect(idsOf(root)).toEqual(['s1', 's2']);
        expect(idsOf(findNode(root, 's1'))).toEqual(['b', 'a', 'c']);
    });

    it('treats the index as a position after the node was taken out', () => {
        const root = sampleTree();
        expect(moveNode(root, 'a', 'root', 1)).toBe(true);
        expect(idsOf(root)).toEqual(['s1', 'a', 's2']);
    });

    it('refuses to move a node into itself or its own subtree and leaves the tree untouched', () => {
        const root = sampleTree();
        expect(moveNode(root, 's1', 's1', 0)).toBe(false);
        expect(moveNode(root, 'root', 's1', 0)).toBe(false);
        expect(moveNode(root, 'a', 'b', 0)).toBe(false);
        expect(idsOf(root)).toEqual(['a', 's1', 's2']);
    });
});

describe('moveUp / moveDown', () => {
    it('swaps with the neighbouring sibling', () => {
        const root = sampleTree();
        expect(move(root, 'b', 'down')).toBe(true);
        expect(idsOf(findNode(root, 's1'))).toEqual(['c', 'b']);
        expect(move(root, 'b', 'up')).toBe(true);
        expect(idsOf(findNode(root, 's1'))).toEqual(['b', 'c']);
    });

    it('does nothing at the ends of the list', () => {
        const root = sampleTree();
        expect(move(root, 'a', 'up')).toBe(false);
        expect(move(root, 's2', 'down')).toBe(false);
        expect(move(root, 'root', 'up')).toBe(false);
        expect(idsOf(root)).toEqual(['a', 's1', 's2']);
    });
});

describe('indent / outdent', () => {
    it('indent makes the node the last child of its previous sibling', () => {
        const root = sampleTree();
        expect(move(root, 's2', 'indent')).toBe(true);
        expect(idsOf(root)).toEqual(['a', 's1']);
        expect(idsOf(findNode(root, 's1'))).toEqual(['b', 'c', 's2']);
    });

    it('indent is refused for the first child and for non-container siblings', () => {
        const root = sampleTree();
        expect(move(root, 'a', 'indent')).toBe(false);
        expect(move(root, 's1', 'indent')).toBe(false);
    });

    it('outdent makes the node the next sibling of its parent', () => {
        const root = sampleTree();
        expect(move(root, 'b', 'outdent')).toBe(true);
        expect(idsOf(root)).toEqual(['a', 's1', 'b', 's2']);
        expect(idsOf(findNode(root, 's1'))).toEqual(['c']);
    });

    it('outdent is refused for children of the root', () => {
        const root = sampleTree();
        expect(move(root, 'a', 'outdent')).toBe(false);
    });
});

describe('canMove', () => {
    it('reports exactly the moves that move() would perform', () => {
        const ids = ['root', 'a', 's1', 'b', 'c', 's2'];
        for (const id of ids) {
            for (const kind of ['up', 'down', 'indent', 'outdent'] as const) {
                expect(canMove(sampleTree(), id, kind), `${id} ${kind}`).toBe(move(sampleTree(), id, kind));
            }
        }
    });
});
