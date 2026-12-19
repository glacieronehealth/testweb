import type { TreeNode } from './TreeNode.ts';

// Contract for storing a page. `pageId` is a logical name (e.g. "mainPage"),
// never a file system path; the backend decides where it ends up.
export interface ContentPersistence {
    savePage(pageId: string, root: TreeNode): Promise<void>;
}
