import type { SiteConfig } from '../interfaces/SiteConfig.ts';
import { isValidPageId } from './pageId.ts';

export const DEFAULT_SITE_CONFIG: SiteConfig = { home: 'main' };

// Takes over the valid fields of the parsed `pgd.json`; everything else falls back to the defaults.
export function parseSiteConfig(data: unknown): SiteConfig {
    const raw = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
    return {
        home: isValidPageId(raw.home) ? raw.home : DEFAULT_SITE_CONFIG.home,
    };
}
