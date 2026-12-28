/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageNotFoundError } from '../interfaces/PageRepository.ts';
import { HttpPageRepository } from './HttpPageRepository.ts';

function answer(body: string, status = 200) {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(body, { status }))));
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('HttpPageRepository', () => {
    it('loads a page document', async () => {
        answer('{"id":"root","type":"section"}');
        expect(await new HttpPageRepository().loadPage('docs/a')).toEqual({ id: 'root', type: 'section' });
        expect(vi.mocked(fetch)).toHaveBeenCalledWith('docs/a.json');
    });

    it('treats 404, non-JSON answers and non-pages as not found', async () => {
        for (const [body, status] of [['{}', 404], ['<!doctype html>', 200], ['{"foo":1}', 200]] as const) {
            answer(body, status);
            await expect(new HttpPageRepository().loadPage('a')).rejects.toBeInstanceOf(PageNotFoundError);
        }
    });

    it('rejects invalid ids without a request and reports other HTTP errors', async () => {
        answer('{}', 500);
        await expect(new HttpPageRepository().loadPage('../x')).rejects.toBeInstanceOf(PageNotFoundError);
        expect(vi.mocked(fetch)).not.toHaveBeenCalled();
        await expect(new HttpPageRepository().loadPage('a')).rejects.toThrow('HTTP 500');
    });
});
