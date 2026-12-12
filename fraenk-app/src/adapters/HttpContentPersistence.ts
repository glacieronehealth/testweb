import type { ContentPersistence } from '../interfaces/ContentPersistence.ts';
import type { TreeNode } from '../interfaces/TreeNode.tsx';

export class HttpContentPersistence implements ContentPersistence {
    async savePage(pageId: string, root: TreeNode): Promise<void> {
        const res = await fetch('/api/action', {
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
