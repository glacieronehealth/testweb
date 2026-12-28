/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import type { Asset } from '../interfaces/Asset.ts';
import { acceptFor, assetFolders, assetUrl, defaultAlt, documentLabel, filterAssets, parseKeywords, uploadProblem } from './assetLogic.ts';

const asset = (overrides: Partial<Asset>): Asset => ({
    path: 'uploads/2026/12/a.jpg', filename: 'a.jpg', kind: 'image', year: '2026', month: '12', ...overrides,
});

const fruit = asset({ filename: 'breakfast.jpg', description: 'Some fruit for breakfast', keywords: ['Food'] });
const paper = asset({ filename: 'plan.pdf', kind: 'document', month: '05', title: 'Plan' });

describe('assetUrl', () => {
    it('joins base URL and path without doubled slashes', () => {
        expect(assetUrl('uploads/a.jpg', '/')).toBe('/uploads/a.jpg');
        expect(assetUrl('/uploads/a.jpg', '/site/')).toBe('/site/uploads/a.jpg');
        expect(assetUrl('uploads/a.jpg', './')).toBe('./uploads/a.jpg');
    });
});

describe('filterAssets', () => {
    const all = [fruit, paper];

    it('filters by kind', () => {
        expect(filterAssets(all, { kind: 'document' })).toEqual([paper]);
    });

    it('matches every query word in any text field, ignoring case', () => {
        expect(filterAssets(all, { query: 'FRUIT food' })).toEqual([fruit]);
        expect(filterAssets(all, { query: 'fruit plan' })).toEqual([]);
    });

    it('filters by year or year/month folder', () => {
        expect(filterAssets(all, { folder: '2026' })).toEqual(all);
        expect(filterAssets(all, { folder: '2026/05' })).toEqual([paper]);
    });
});

describe('assetFolders', () => {
    it('lists distinct folders, newest first', () => {
        expect(assetFolders([paper, fruit, fruit])).toEqual(['2026/12', '2026/05']);
    });
});

describe('defaultAlt', () => {
    it('prefers alt, then description, then title', () => {
        expect(defaultAlt(asset({ alt: 'A', description: 'D', title: 'T' }))).toBe('A');
        expect(defaultAlt(asset({ description: 'D', title: 'T' }))).toBe('D');
        expect(defaultAlt(asset({ title: 'T' }))).toBe('T');
        expect(defaultAlt(asset({}))).toBe('');
    });
});

describe('uploadProblem', () => {
    it('accepts allowed types of the requested kind, ignoring case', () => {
        expect(uploadProblem({ name: 'a.JPG', size: 10 }, 'image')).toBeNull();
    });

    it('rejects other kinds, unknown or missing extensions and oversized files', () => {
        expect(uploadProblem({ name: 'a.pdf', size: 10 }, 'image')).not.toBeNull();
        expect(uploadProblem({ name: 'a.exe', size: 10 }, 'image')).not.toBeNull();
        expect(uploadProblem({ name: 'jpg', size: 10 }, 'image')).not.toBeNull();
        expect(uploadProblem({ name: 'a.jpg', size: 10 * 1024 * 1024 + 1 }, 'image')).not.toBeNull();
    });
});

describe('parseKeywords / acceptFor', () => {
    it('splits, trims and drops empty keywords', () => {
        expect(parseKeywords(' a, b ,,c ')).toEqual(['a', 'b', 'c']);
        expect(parseKeywords('')).toEqual([]);
    });

    it('lists the extensions of a kind', () => {
        expect(acceptFor('document')).toBe('.pdf');
    });
});

describe('documentLabel', () => {
    it('uses the label, or the file name if the label is empty or blank', () => {
        expect(documentLabel('uploads/2026/12/plan.pdf', 'Our plan')).toBe('Our plan');
        expect(documentLabel('uploads/2026/12/plan.pdf', '  ')).toBe('plan.pdf');
        expect(documentLabel('plan.pdf', '')).toBe('plan.pdf');
    });
});
