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

  isEditing(id: string): boolean {
    return this.selectedId === id;
  }
}
