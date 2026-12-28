/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { makeAutoObservable } from "mobx";

export class EditorStore {
  selectedId: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  select(id: string) {
    this.selectedId = id;
  }

  deselect() {
    this.selectedId = null;
  }

  get isEditingAny(): boolean {
    return this.selectedId !== null;
  }

  isEditing(id: string): boolean {
    return this.selectedId === id;
  }

  toggleEditing(id: string) {
    // Ignore the request while a different node is in edit mode.
    if (this.selectedId !== null && this.selectedId !== id) {
      return;
    }
    this.selectedId = this.selectedId === id ? null : id;
  }
}
