/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { ContentStore } from './ContentStore';
import { EditorStore } from './EditorStore';
import { ModeStore } from './ModeStore';
import { FormattingStore } from './FormattingStore';
import { AssetStore } from './AssetStore';
import { SiteStore } from './SiteStore';
import { PageAdminStore } from './PageAdminStore';
import { frameIds } from '../pages/pageFrame.ts';

export class RootStore {
  contentStore: ContentStore;
  headerStore: ContentStore;
  footerStore: ContentStore;
  editorStore: EditorStore;
  modeStore: ModeStore;
  formatStore: FormattingStore;
  assetStore: AssetStore;
  siteStore: SiteStore;
  pageAdminStore: PageAdminStore;

  constructor() {
    this.contentStore = new ContentStore();
    this.headerStore = new ContentStore();
    this.footerStore = new ContentStore();
    this.editorStore = new EditorStore();
    this.modeStore = new ModeStore();
    this.formatStore = new FormattingStore();
    this.assetStore = new AssetStore();
    this.siteStore = new SiteStore();
    this.pageAdminStore = new PageAdminStore();
  }

  // Loads the site config, then the page the location search string (e.g. "?page=about") asks for,
  // then the header and footer documents that page uses.
  async start(search: string) {
    await this.siteStore.load();
    await this.contentStore.loadPage(this.siteStore.pageIdFor(search));
    await this.loadFrame();
  }

  // (Re)loads the header and footer documents the current page and site config ask for.
  async loadFrame() {
    const ids = frameIds(this.contentStore.root, this.siteStore.config);
    await Promise.all([this.headerStore.loadPage(ids.header), this.footerStore.loadPage(ids.footer)]);
  }
}

export const rootStore = new RootStore();

