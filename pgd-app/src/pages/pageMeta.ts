import type { SiteConfig } from '../interfaces/SiteConfig.ts';
import type { TreeNode } from '../interfaces/TreeNode.ts';
import { stringProp } from '../interfaces/TreeNode.ts';

// Shown when neither page nor site has a title.
export const FALLBACK_TITLE = 'Static Page Doctor (PgD)';

export interface PageMeta {
    title: string;
    description: string;
}

// Tab title and meta description of a page: its own root props `title` / `description`, the site's as fallback.
// The title reads "Page – Site" if both exist.
export function pageMeta(root: TreeNode | null, config: SiteConfig): PageMeta {
    const own = (key: string) => (root ? stringProp(root, key).trim() : '');
    const pageTitle = own('title');
    const siteTitle = config.title.trim();
    return {
        title: pageTitle !== '' && siteTitle !== '' ? `${pageTitle} – ${siteTitle}` : pageTitle || siteTitle || FALLBACK_TITLE,
        description: own('description') || config.description.trim(),
    };
}
