/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { makeAutoObservable, runInAction } from 'mobx';
import type { SiteConfig, SiteConfigWriter, SiteRepository } from '../interfaces/SiteConfig.ts';
import { HttpSiteConfigWriter } from '../adapters/HttpSiteConfigWriter.ts';
import { HttpSiteRepository } from '../adapters/HttpSiteRepository.ts';
import { pageHref, requestedPageId } from '../pages/pageLocation.ts';
import { DEFAULT_SITE_CONFIG } from '../pages/siteConfig.ts';

// Site-wide state: the config from `sped.json` and the mapping between URLs and page ids.
export class SiteStore {
  config: SiteConfig = DEFAULT_SITE_CONFIG;
  saving = false;
  saveError: string | null = null;

  private readonly repository: SiteRepository;
  private readonly writer: SiteConfigWriter;

  constructor(
    repository: SiteRepository = new HttpSiteRepository(),
    writer: SiteConfigWriter = new HttpSiteConfigWriter(),
  ) {
    this.repository = repository;
    this.writer = writer;
    makeAutoObservable<SiteStore, 'repository' | 'writer'>(this, { repository: false, writer: false });
  }

  async load() {
    const config = await this.repository.loadConfig();
    runInAction(() => {
      this.config = config;
    });
  }

  // Resolves to whether the config was saved (see `saveError` otherwise).
  async save(config: SiteConfig): Promise<boolean> {
    this.saving = true;
    this.saveError = null;
    try {
      await this.writer.saveConfig(config);
      runInAction(() => {
        this.config = config;
        this.saving = false;
      });
      return true;
    } catch (err) {
      runInAction(() => {
        this.saveError = err instanceof Error ? err.message : 'The site config could not be saved';
        this.saving = false;
      });
      return false;
    }
  }

  // The page a location search string asks for; no `page` parameter means the home page.
  pageIdFor(search: string): string {
    return requestedPageId(search) ?? this.config.home;
  }

  href(pageId: string): string {
    return pageHref(pageId, this.config.home);
  }
}
