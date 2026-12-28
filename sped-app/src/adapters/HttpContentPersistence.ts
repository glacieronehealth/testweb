/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { ContentPersistence } from '../interfaces/ContentPersistence.ts';
import type { TreeNode } from '../interfaces/TreeNode.ts';

export class HttpContentPersistence implements ContentPersistence {
    async savePage(pageId: string, root: TreeNode): Promise<void> {
        const res = await fetch('api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'save-item', pageId, content: root }),
        });
        if (!res.ok) {
            const body = (await res.json().catch(() => null)) as { error?: string } | null;
            throw new Error(body?.error ?? `HTTP ${String(res.status)}`);
        }
    }
}
