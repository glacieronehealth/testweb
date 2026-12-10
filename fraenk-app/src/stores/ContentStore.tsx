import { makeAutoObservable, runInAction, toJS } from 'mobx';
import type { TreeNode } from "../interfaces/TreeNode.tsx";

export class ContentStore {
  root: TreeNode | null = null;
  loading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadJson(url: string) {
    this.loading = true;
    this.error = null;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as TreeNode;
      runInAction(() => {
        this.root = data;
        this.loading = false;
      });
    } catch (err) {
      runInAction(() => {
        this.error = err instanceof Error ? err.message : 'Load error';
        this.loading = false;
      });
    }
  }

  updateNodeType(node: TreeNode, nextType: TreeNode['type']) {
    node.type = nextType;
  }

  updateNodeProps(id: string, patch: Record<string, unknown>) {
    const node = this.findNode(id);
    if (node?.props) Object.assign(node.props, patch);
  }

  addChild(parentId: string, child: TreeNode) {
    const parent = this.findNode(parentId);
    if (!parent) return;
    (parent.children ??= []).push(child);
  }

  removeChild(parentId: string, childId: string) {
    const parent = this.findNode(parentId);
    if (parent?.children)
      parent.children = parent.children.filter(c => c.id !== childId);
  }

  removeNode(id: string) {
    // The root node cannot be removed (yet).
    if (this.root?.id === id) return;
    const parent = this.findParent(id);
    if (parent?.children)
      parent.children = parent.children.filter(c => c.id !== id);
  }

  findParent(id: string, current: TreeNode | null = this.root): TreeNode | null {
    if (!current) return null;
    for (const child of current.children ?? []) {
      if (child.id === id) return current;
      const found = this.findParent(id, child);
      if (found) return found;
    }
    return null;
  }

  findNode(id: string, current: TreeNode | null = this.root): TreeNode | null {
    if (!current) return null;
    if (current.id === id) return current;
    for (const child of current.children ?? []) {
      const found = this.findNode(id, child);
      if (found) return found;
    }
    return null;
  }

  toPlainJson() {
    return toJS(this.root);
  }
}
