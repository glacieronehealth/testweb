import type { NodeType, TreeNode } from '../interfaces/TreeNode.ts';
import { canHaveChildren } from './treeOperations.ts';

// Props a freshly created node starts with; types not listed start without props.
const DEFAULT_PROPS: Partial<Record<NodeType, () => Record<string, unknown>>> = {
    text: () => ({ value: '<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>' }),
};

// Not crypto.randomUUID(): that is unavailable in insecure contexts (e.g. plain http on a LAN address).
function newId(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function createNode(type: NodeType): TreeNode {
    const node: TreeNode = { id: newId(), type };
    const props = DEFAULT_PROPS[type]?.();
    if (props) node.props = props;
    if (canHaveChildren(node)) node.children = [];
    return node;
}
