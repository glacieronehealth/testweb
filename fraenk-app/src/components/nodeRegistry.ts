import type { ComponentType } from 'react';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import type { TreeNode } from '../interfaces/TreeNode.tsx';
import Text from './Text.tsx';

// Maps a node type to its component. Adding a node type = one entry here
// (plus the extension of the `TreeNode['type']` union). Types without an entry
// have no dedicated component yet.
const NODE_COMPONENTS: Partial<Record<TreeNode['type'], ComponentType<NodeComponentProps>>> = {
    text: Text,
};

export function componentFor(type: TreeNode['type']): ComponentType<NodeComponentProps> | undefined {
    return NODE_COMPONENTS[type];
}
