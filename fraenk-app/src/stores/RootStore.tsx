import { createContext, useContext } from 'react';
import { ContentStore } from './ContentStore';
import { EditorStore } from './EditorStore';
import { ModeStore } from './ModeStore';

export class RootStore {
  contentStore: ContentStore;
  editorStore: EditorStore;
  modeStore: ModeStore;

  constructor() {
    this.contentStore = new ContentStore();
    this.editorStore = new EditorStore();
    this.modeStore = new ModeStore();
  }
}

export const rootStore = new RootStore();
const StoreContext = createContext<RootStore>(rootStore);

export const StoreProvider = StoreContext.Provider;
export const useStores = () => useContext(StoreContext);

