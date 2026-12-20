import { makeAutoObservable, runInAction } from 'mobx';
import type { SiteConfig, SiteRepository } from '../interfaces/SiteConfig.ts';
import { HttpSiteRepository } from '../adapters/HttpSiteRepository.ts';
import { pageHref, requestedPageId } from '../pages/pageLocation.ts';
import { DEFAULT_SITE_CONFIG } from '../pages/siteConfig.ts';

// Site-wide state: the config from `pgd.json` and the mapping between URLs and page ids.
export class SiteStore {
  config: SiteConfig = DEFAULT_SITE_CONFIG;

  private readonly repository: SiteRepository;

  constructor(repository: SiteRepository = new HttpSiteRepository()) {
    this.repository = repository;
    makeAutoObservable<SiteStore, 'repository'>(this, { repository: false });
  }

  async load() {
    const config = await this.repository.loadConfig();
    runInAction(() => {
      this.config = config;
    });
  }

  // The page a location search string asks for; no `page` parameter means the home page.
  pageIdFor(search: string): string {
    return requestedPageId(search) ?? this.config.home;
  }

  href(pageId: string): string {
    return pageHref(pageId, this.config.home);
  }
}
