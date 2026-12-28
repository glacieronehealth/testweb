/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { makeAutoObservable, runInAction, toJS } from 'mobx';
import type { MoveKind, NodeType, TreeNode } from "../interfaces/TreeNode.ts";
import type { ContentPersistence } from "../interfaces/ContentPersistence.ts";
import { PageNotFoundError } from "../interfaces/PageRepository.ts";
import type { PageRepository } from "../interfaces/PageRepository.ts";
import { HttpContentPersistence } from "../adapters/HttpContentPersistence.ts";
import { HttpPageRepository } from "../adapters/HttpPageRepository.ts";
import { createNode } from "../tree/createNode.ts";
import { applyPanelLayout } from "../tree/panelLayout.ts";
import { canMove, findNode, insertChild, isFixed, move, removeNode } from "../tree/treeOperations.ts";

export class ContentStore {
  root: TreeNode | null = null;
  loading = false;
  error: string | null = null;
  // True if the requested page does not exist (as opposed to other load errors).
  notFound = false;
  saveError: string | null = null;
  saving = false;
  pageId = 'main';
  // Bumped on restore so editors re-initialise from the restored content.
  revision = 0;
  // Last loaded or saved state; cancel reverts to it.
  private snapshot: TreeNode | null = null;

  private readonly persistence: ContentPersistence;
  private readonly pages: PageRepository;

  constructor(
    persistence: ContentPersistence = new HttpContentPersistence(),
    pages: PageRepository = new HttpPageRepository(),
  ) {
    this.persistence = persistence;
    this.pages = pages;
    makeAutoObservable<ContentStore, 'snapshot' | 'persistence' | 'pages'>(this, {
      snapshot: false,
      persistence: false,
      pages: false,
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

  // The root and panel cells can neither be removed nor moved.
  isFixed(id: string): boolean {
    const node = this.root && findNode(this.root, id);
    return !this.root || !node || isFixed(this.root, node);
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

  moveAndSave(id: string, kind: MoveKind): Promise<boolean> {
    return this.mutateAndSave((root) => move(root, id, kind));
  }

  canMove(id: string, kind: MoveKind): boolean {
    return this.root !== null && canMove(this.root, id, kind);
  }

  cancelChanges() {
    if (!this.snapshot) return;
    this.root = structuredClone(this.snapshot);
    this.saveError = null;
    this.revision++;
  }

  // The page is loaded through the PageRepository; a missing page sets `notFound`.
  async loadPage(pageId: string) {
    this.loading = true;
    this.error = null;
    this.notFound = false;
    // Set up front so that the 404 document knows which page was asked for.
    this.pageId = pageId;
    try {
      const data = await this.pages.loadPage(pageId);
      runInAction(() => {
        this.root = data;
        this.snapshot = structuredClone(data);
        this.loading = false;
      });
    } catch (err) {
      runInAction(() => {
        this.error = err instanceof Error ? err.message : 'Load error';
        this.notFound = err instanceof PageNotFoundError;
        this.loading = false;
      });
    }
  }

  updateNodeProps(id: string, patch: Record<string, unknown>) {
    const node = this.root && findNode(this.root, id);
    if (!node) return;
    node.props = { ...node.props, ...patch };
  }

  // Not saved by itself; like updateNodeProps it is part of an edit that is saved or cancelled as a whole.
  updatePanelLayout(id: string, columns: number[], rows: number) {
    const node = this.root && findNode(this.root, id);
    if (node) applyPanelLayout(node, columns, rows);
  }

  toPlainJson() {
    return toJS(this.root);
  }
}
