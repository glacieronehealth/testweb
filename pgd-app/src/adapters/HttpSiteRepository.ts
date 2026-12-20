import type { SiteConfig, SiteRepository } from '../interfaces/SiteConfig.ts';
import { DEFAULT_SITE_CONFIG, parseSiteConfig } from '../pages/siteConfig.ts';

// Loads `pgd.json` relative to the folder index.html is served from.
export class HttpSiteRepository implements SiteRepository {
    async loadConfig(): Promise<SiteConfig> {
        try {
            const res = await fetch('pgd.json');
            if (!res.ok) return DEFAULT_SITE_CONFIG;
            return parseSiteConfig(await res.json());
        } catch {
            return DEFAULT_SITE_CONFIG;
        }
    }
}
