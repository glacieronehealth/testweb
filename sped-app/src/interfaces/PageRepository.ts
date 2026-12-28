/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { TreeNode } from './TreeNode.ts';

// A page that does not exist or is not a page document (unknown id, HTTP 404,
// or an answer that is not JSON, e.g. an `index.html` fallback with status 200).
export class PageNotFoundError extends Error {
    constructor(pageId: string) {
        super(`Page not found: ${pageId}`);
        this.name = 'PageNotFoundError';
    }
}

// Contract for loading a page. `pageId` is a logical name (a relative path
// without extension), never a file system path; see ContentPersistence for saving.
export interface PageRepository {
    // Rejects with PageNotFoundError if the page does not exist, with an Error on other failures.
    loadPage(pageId: string): Promise<TreeNode>;
}
