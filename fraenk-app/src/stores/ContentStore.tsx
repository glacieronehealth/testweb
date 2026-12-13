import { makeAutoObservable, runInAction, toJS } from 'mobx';
import type { NodeType, TreeNode } from "../interfaces/TreeNode.ts";
import type { ContentPersistence } from "../interfaces/ContentPersistence.ts";
import { HttpContentPersistence } from "../adapters/HttpContentPersistence.ts";
import { createNode } from "../tree/createNode.ts";
import { findNode, indent, insertChild, moveDown, moveUp, outdent, removeNode } from "../tree/treeOperations.ts";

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

  isRoot(id: string): boolean {
    return this.root?.id === id;
  }

  // Structural changes are persisted immediately; if saving fails they are rolled back.
  private async mutateAndSave(mutation: (root: TreeNode) => boolean): Promise<boolean> {
    const before = this.toPlainJson();
    if (!this.root || !before || !mutation(this.root)) return false;
    const ok = await this.save();
    if (!ok) {
      runInAction(() => {
        this.root = before;
        this.revision++;
      });
    }
    return ok;
  }

  // Resolves to the id of the new node, or null if it could not be added or saved.
  async addNodeAndSave(parentId: string, type: NodeType, index?: number): Promise<string | null> {
    const node = createNode(type);
    const ok = await this.mutateAndSave((root) => insertChild(root, parentId, node, index));
    return ok ? node.id : null;
  }

  removeNodeAndSave(id: string): Promise<boolean> {
    return this.mutateAndSave((root) => removeNode(root, id));
  }

  moveUpAndSave(id: string): Promise<boolean> {
    return this.mutateAndSave((root) => moveUp(root, id));
  }

  moveDownAndSave(id: string): Promise<boolean> {
    return this.mutateAndSave((root) => moveDown(root, id));
  }

  indentAndSave(id: string): Promise<boolean> {
    return this.mutateAndSave((root) => indent(root, id));
  }

  outdentAndSave(id: string): Promise<boolean> {
    return this.mutateAndSave((root) => outdent(root, id));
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

  updateNodeProps(id: string, patch: Record<string, unknown>) {
    const node = this.root && findNode(this.root, id);
    if (!node) return;
    node.props = { ...node.props, ...patch };
  }

  toPlainJson() {
    return toJS(this.root);
  }
}
