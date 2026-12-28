/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import type { ContentPersistence } from '../interfaces/ContentPersistence.ts';
import { PageNotFoundError } from '../interfaces/PageRepository.ts';
import type { TreeNode } from '../interfaces/TreeNode.ts';
import { ContentStore } from './ContentStore.tsx';

function sampleRoot(): TreeNode {
    return { id: 'root', type: 'section', children: [{ id: 'a', type: 'text' }, { id: 'b', type: 'text' }] };
}

function storeWith(persistence: ContentPersistence): ContentStore {
    const store = new ContentStore(persistence);
    store.root = sampleRoot();
    return store;
}

const workingPersistence = (saved: TreeNode[]): ContentPersistence => ({
    savePage: (_pageId, root) => {
        saved.push(root);
        return Promise.resolve();
    },
});

const failingPersistence: ContentPersistence = {
    savePage: () => Promise.reject(new Error('disk full')),
};

const childIds = (store: ContentStore) => (store.root?.children ?? []).map((child) => child.id);

describe('ContentStore structural changes', () => {
    it('persists an added node and returns its id', async () => {
        const saved: TreeNode[] = [];
        const store = storeWith(workingPersistence(saved));

        const id = await store.addNodeAndSave('root', 'text', 1);

        expect(id).not.toBeNull();
        expect(childIds(store)).toEqual(['a', id, 'b']);
        expect(saved).toHaveLength(1);
        expect(saved[0].children).toHaveLength(3);
    });

    it('persists moves and removals', async () => {
        const store = storeWith(workingPersistence([]));

        expect(await store.moveAndSave('a', 'down')).toBe(true);
        expect(childIds(store)).toEqual(['b', 'a']);
        expect(await store.removeNodeAndSave('b')).toBe(true);
        expect(childIds(store)).toEqual(['a']);
    });

    it('does not save when the operation is invalid', async () => {
        const saved: TreeNode[] = [];
        const store = storeWith(workingPersistence(saved));

        expect(await store.moveAndSave('a', 'up')).toBe(false);
        expect(await store.removeNodeAndSave('root')).toBe(false);
        expect(await store.addNodeAndSave('a', 'text')).toBeNull();
        expect(saved).toHaveLength(0);
    });

    it('rolls back and reports the error when saving fails', async () => {
        const store = storeWith(failingPersistence);
        const revision = store.revision;

        expect(await store.removeNodeAndSave('a')).toBe(false);
        expect(await store.addNodeAndSave('root', 'text')).toBeNull();

        expect(childIds(store)).toEqual(['a', 'b']);
        expect(store.saveError).toBe('disk full');
        expect(store.revision).toBeGreaterThan(revision);
    });
});

describe('ContentStore with an observable tree', () => {
    it('adds a node to a container without a child list', async () => {
        const store = new ContentStore(workingPersistence([]));
        store.root = { id: 'root', type: 'section' };

        const id = await store.addNodeAndSave('root', 'text');

        expect(childIds(store)).toEqual([id]);
    });
});

describe('ContentStore.updateNodeProps', () => {
    it('creates props if the node has none', () => {
        const store = storeWith(workingPersistence([]));
        store.updateNodeProps('a', { value: 'x' });
        expect(store.root?.children?.[0].props).toEqual({ value: 'x' });
    });
});

describe('ContentStore page loading', () => {
    it('loads a page through the repository and remembers its id', async () => {
        const store = new ContentStore(workingPersistence([]), { loadPage: () => Promise.resolve(sampleRoot()) });

        await store.loadPage('about');

        expect(store.root?.id).toBe('root');
        expect(store.pageId).toBe('about');
        expect(store.error).toBeNull();
        expect(store.notFound).toBe(false);
    });

    it('flags a missing page as not found, other failures as plain errors', async () => {
        const missing = new ContentStore(workingPersistence([]), {
            loadPage: (pageId) => Promise.reject(new PageNotFoundError(pageId)),
        });
        await missing.loadPage('nope');
        expect(missing.notFound).toBe(true);
        expect(missing.pageId).toBe('nope');
        expect(missing.root).toBeNull();

        const broken = new ContentStore(workingPersistence([]), { loadPage: () => Promise.reject(new Error('HTTP 500')) });
        await broken.loadPage('main');
        expect(broken.notFound).toBe(false);
        expect(broken.error).toBe('HTTP 500');
    });
});
