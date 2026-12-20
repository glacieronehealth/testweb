// Something that points to a page; reported by the server before a rename or delete.
export interface PageReference {
    // 'pgd.json' (the site config) or the id of the page document that contains the reference.
    source: string;
    kind: 'home' | 'defaultHeader' | 'defaultFooter' | 'headerId' | 'footerId' | 'menu' | 'link';
    // Label of the menu item, for kind 'menu'.
    label?: string;
}

// A reference whose target page does not exist.
export interface BrokenReference extends PageReference {
    target: string;
}

// Page management on the content directory (dev mode only). All methods reject with the server's message.
export interface PageAdminRepository {
    listPages(): Promise<string[]>;
    findReferences(pageId: string): Promise<PageReference[]>;
    // Every reference (site config, frames, menus, text links) to a page that does not exist.
    checkLinks(): Promise<BrokenReference[]>;
    createPage(pageId: string): Promise<void>;
    // Also moves the page; references are rewritten by the server.
    renamePage(pageId: string, newPageId: string): Promise<void>;
    deletePage(pageId: string): Promise<void>;
}
