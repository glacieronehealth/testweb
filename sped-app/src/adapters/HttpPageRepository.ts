/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { PageRepository } from '../interfaces/PageRepository.ts';
import { PageNotFoundError } from '../interfaces/PageRepository.ts';
import type { TreeNode } from '../interfaces/TreeNode.ts';
import { isValidPageId } from '../pages/pageId.ts';

function isTreeNode(data: unknown): data is TreeNode {
    if (typeof data !== 'object' || data === null) return false;
    const node = data as Record<string, unknown>;
    return typeof node.id === 'string' && typeof node.type === 'string';
}

// Loads `<pageId>.json` relative to the folder index.html is served from.
export class HttpPageRepository implements PageRepository {
    async loadPage(pageId: string): Promise<TreeNode> {
        if (!isValidPageId(pageId)) throw new PageNotFoundError(pageId);
        const res = await fetch(`${pageId}.json`);
        if (res.status === 404) throw new PageNotFoundError(pageId);
        if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
        // Some hosts answer unknown paths with index.html and status 200.
        const data = (await res.json().catch(() => null)) as unknown;
        if (!isTreeNode(data)) throw new PageNotFoundError(pageId);
        return data;
    }
}
