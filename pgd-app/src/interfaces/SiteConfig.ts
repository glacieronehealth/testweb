// Site-wide settings from `pgd.json`: tiny on purpose, no page list (see DESIGN.md).
export interface SiteConfig {
    // pageId of the start page.
    home: string;
}

// Contract for loading the site config. Never rejects: a missing or invalid
// config yields the built-in defaults, so the site keeps working.
export interface SiteRepository {
    loadConfig(): Promise<SiteConfig>;
}
