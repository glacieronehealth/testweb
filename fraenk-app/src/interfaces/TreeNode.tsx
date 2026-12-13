
export interface TreeNode {
  id: string;
  type: 'section' | 'text' | 'list';
  props?: Record<string, unknown>;
  children?: TreeNode[];
}

export function valueOf(node: TreeNode): string {
  const value = node.props?.value;
  return typeof value === 'string' ? value : "";
}

