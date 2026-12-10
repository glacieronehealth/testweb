
export interface TreeNode {
  id: string;
  type: 'section' | 'text' | 'list';
  props?: Record<string, unknown>;
  children?: TreeNode[];
}

export function valueOf(node: TreeNode): string {
  return String(node.props?.value ?? "");
}

