/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { BrokenReference, PageAdminRepository, PageReference } from '../interfaces/PageAdmin.ts';

async function failure(res: Response): Promise<Error> {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    return new Error(body?.error ?? `HTTP ${String(res.status)}`);
}

export class HttpPageAdminRepository implements PageAdminRepository {
    async listPages(): Promise<string[]> {
        const res = await fetch('api/pages');
        if (!res.ok) throw await failure(res);
        return (await res.json()) as string[];
    }

    async findReferences(pageId: string): Promise<PageReference[]> {
        const body = await this.action({ action: 'page-references', pageId });
        return (body as { references: PageReference[] }).references;
    }

    async checkLinks(): Promise<BrokenReference[]> {
        const body = await this.action({ action: 'check-links' });
        return (body as { broken: BrokenReference[] }).broken;
    }

    async createPage(pageId: string): Promise<void> {
        await this.action({ action: 'create-page', pageId });
    }

    // The user has seen the references (see PageActionDialog), so the server is told to go ahead.
    async renamePage(pageId: string, newPageId: string): Promise<void> {
        await this.action({ action: 'rename-page', pageId, newPageId, confirm: true });
    }

    async deletePage(pageId: string): Promise<void> {
        await this.action({ action: 'delete-page', pageId, confirm: true });
    }

    private async action(payload: Record<string, unknown>): Promise<unknown> {
        const res = await fetch('api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        if (!res.ok) throw await failure(res);
        return res.json();
    }
}
