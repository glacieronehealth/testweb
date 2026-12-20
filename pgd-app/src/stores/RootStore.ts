import { ContentStore } from './ContentStore';
import { EditorStore } from './EditorStore';
import { ModeStore } from './ModeStore';
import { FormattingStore } from './FormattingStore';
import { AssetStore } from './AssetStore';
import { SiteStore } from './SiteStore';

export class RootStore {
  contentStore: ContentStore;
  editorStore: EditorStore;
  modeStore: ModeStore;
  formatStore: FormattingStore;
  assetStore: AssetStore;
  siteStore: SiteStore;

  constructor() {
    this.contentStore = new ContentStore();
    this.editorStore = new EditorStore();
    this.modeStore = new ModeStore();
    this.formatStore = new FormattingStore();
    this.assetStore = new AssetStore();
    this.siteStore = new SiteStore();
  }

  // Loads the site config, then the page the location search string (e.g. "?page=about") asks for.
  async start(search: string) {
    await this.siteStore.load();
    await this.contentStore.loadPage(this.siteStore.pageIdFor(search));
  }
}

export const rootStore = new RootStore();

