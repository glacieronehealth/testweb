import { ContentStore } from './ContentStore';
import { EditorStore } from './EditorStore';
import { ModeStore } from './ModeStore';
import { FormattingStore } from './FormattingStore';
import { AssetStore } from './AssetStore';

export class RootStore {
  contentStore: ContentStore;
  editorStore: EditorStore;
  modeStore: ModeStore;
  formatStore: FormattingStore;
  assetStore: AssetStore;

  constructor() {
    this.contentStore = new ContentStore();
    this.editorStore = new EditorStore();
    this.modeStore = new ModeStore();
    this.formatStore = new FormattingStore();
    this.assetStore = new AssetStore();
  }
}

export const rootStore = new RootStore();

