import { makeAutoObservable, runInAction, toJS } from 'mobx';
import type { TreeNode } from "../interfaces/TreeNode.tsx";
import type { ContentPersistence } from "../interfaces/ContentPersistence.ts";
import { HttpContentPersistence } from "../adapters/HttpContentPersistence.ts";

export class ContentStore {
  root: TreeNode | null = null;
  loading = false;
  error: string | null = null;
  saveError: string | null = null;
  saving = false;
  pageId = 'fraenk';
  // Bumped on restore so editors re-initialise from the restored content.
  revision = 0;
  // Last loaded or saved state; cancel reverts to it.
  private snapshot: TreeNode | null = null;

  private readonly persistence: ContentPersistence;

  constructor(persistence: ContentPersistence = new HttpContentPersistence()) {
    this.persistence = persistence;
    makeAutoObservable<ContentStore, 'snapshot' | 'persistence'>(this, {
      snapshot: false,
      persistence: false,
    });
  }

  async save(): Promise<boolean> {
    const content = this.toPlainJson();
    if (!content) return false;
    this.saving = true;
    this.saveError = null;
    try {
      await this.persistence.savePage(this.pageId, content);
      runInAction(() => {
        this.snapshot = content;
        this.saving = false;
      });
      return true;
    } catch (err) {
      runInAction(() => {
        this.saveError = err instanceof Error ? err.message : 'Save error';
        this.saving = false;
      });
      return false;
    }
  }

  // Deletion is persisted immediately; if saving fails it is rolled back.
  async removeNodeAndSave(id: string): Promise<boolean> {
    const before = this.toPlainJson();
    this.removeNode(id);
    const ok = await this.save();
    if (!ok && before) {
      runInAction(() => {
        this.root = before;
        this.revision++;
      });
    }
    return ok;
  }

  cancelChanges() {
    if (!this.snapshot) return;
    this.root = structuredClone(this.snapshot);
    this.saveError = null;
    this.revision++;
  }

  async loadJson(url: string) {
    this.loading = true;
    this.error = null;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
      const data = (await res.json()) as TreeNode;
      runInAction(() => {
        this.root = data;
        this.snapshot = structuredClone(data);
        this.pageId = url.split('/').pop()?.replace(/\.json$/, '') ?? this.pageId;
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
