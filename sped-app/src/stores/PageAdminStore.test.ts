/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import type { PageAdminRepository } from '../interfaces/PageAdmin.ts';
import { PageAdminStore } from './PageAdminStore.ts';

function fakeRepository(pages: string[], failWith?: string): PageAdminRepository {
    const fail = () => (failWith ? Promise.reject(new Error(failWith)) : Promise.resolve());
    return {
        listPages: () => Promise.resolve([...pages]),
        findReferences: () => (failWith ? Promise.reject(new Error(failWith)) : Promise.resolve([{ source: 'a', kind: 'headerId' as const }])),
        checkLinks: () => Promise.resolve([{ source: 'a', kind: 'link' as const, target: 'gone' }]),
        createPage: (id) => fail().then(() => { pages.push(id); }),
        renamePage: (id, newId) => fail().then(() => { pages[pages.indexOf(id)] = newId; }),
        deletePage: (id) => fail().then(() => { pages.splice(pages.indexOf(id), 1); }),
    };
}

describe('PageAdminStore', () => {
    it('loads the list and refreshes it after each change', async () => {
        const store = new PageAdminStore(fakeRepository(['main']));
        await store.load();
        expect(store.loaded).toBe(true);
        expect(store.exists('main')).toBe(true);

        expect(await store.create('news')).toBe(true);
        expect(await store.rename('news', 'press')).toBe(true);
        expect(store.pages).toEqual(['main', 'press']);
        expect(await store.delete('press')).toBe(true);
        expect(store.pages).toEqual(['main']);
        expect(store.busy).toBe(false);
    });

    it('keeps the server message and reports failure', async () => {
        const store = new PageAdminStore(fakeRepository(['main'], 'Page already exists'));
        expect(await store.create('main')).toBe(false);
        expect(store.error).toBe('Page already exists');
        expect(store.busy).toBe(false);
        expect(await store.references('main')).toBeNull();
    });

    it('returns broken references', async () => {
        const store = new PageAdminStore(fakeRepository(['main']));
        expect(await store.checkLinks()).toEqual([{ source: 'a', kind: 'link', target: 'gone' }]);
    });

    it('returns references', async () => {
        const store = new PageAdminStore(fakeRepository(['main']));
        expect(await store.references('main')).toEqual([{ source: 'a', kind: 'headerId' }]);
    });
});
