
// All node types the content model knows, in the order they are offered to the user.
export const NODE_TYPES = ['section', 'text', 'list'] as const;

export type NodeType = (typeof NODE_TYPES)[number];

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

