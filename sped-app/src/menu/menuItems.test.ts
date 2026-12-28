/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { addItem, moveItem, parseMenuItems, removeItem, setGroup, updateItem, visibleItems } from './menuItems.ts';
import type { MenuItem } from './menuItems.ts';

const tree: MenuItem[] = [
    { label: 'Home', target: 'main' },
    { label: 'Reports', items: [{ label: 'Q1', target: 'reports/q1' }, { label: 'Q2', target: 'reports/q2', hidden: true }] },
];

describe('parseMenuItems', () => {
    it('keeps valid links and groups', () => {
        expect(parseMenuItems(tree)).toEqual(tree);
    });

    it('drops malformed items instead of failing', () => {
        const raw = [
            null, 'x', { label: '' }, { label: 'No target' }, { label: 'Bad', target: '../x' },
            { label: 'Ok', target: 'a/b', hidden: 'yes' },
            { label: 'Group', items: [{ label: 7 }] },
        ];
        expect(parseMenuItems(raw)).toEqual([{ label: 'Ok', target: 'a/b' }, { label: 'Group', items: [] }]);
        expect(parseMenuItems('nope')).toEqual([]);
    });
});

describe('visibleItems', () => {
    it('removes hidden items and empty groups for visitors', () => {
        const items: MenuItem[] = [...tree, { label: 'Drafts', items: [{ label: 'D', target: 'd', hidden: true }] }, { label: 'Secret', target: 's', hidden: true }];
        expect(visibleItems(items, false)).toEqual([
            tree[0],
            { label: 'Reports', items: [{ label: 'Q1', target: 'reports/q1' }] },
        ]);
    });

    it('shows everything to authors', () => {
        expect(visibleItems(tree, true)).toBe(tree);
    });
});

describe('editing', () => {
    it('adds at the top level and inside groups, but not into links', () => {
        expect(addItem(tree, []).length).toBe(3);
        expect(addItem(tree, [1])[1].items?.length).toBe(3);
        expect(addItem(tree, [0])).toBe(tree);
    });

    it('updates, removes and moves without mutating the input', () => {
        const copy = structuredClone(tree);
        expect(updateItem(tree, [1, 0], { label: 'Quarter 1' })[1].items?.[0].label).toBe('Quarter 1');
        expect(removeItem(tree, [1, 1])[1].items).toEqual([tree[1].items?.[0]]);
        expect(moveItem(tree, [1], -1).map((i) => i.label)).toEqual(['Reports', 'Home']);
        expect(moveItem(tree, [0], -1)).toEqual(tree);
        expect(moveItem(tree, [1, 1], 1)).toEqual(tree);
        expect(tree).toEqual(copy);
    });

    it('switches between link and group', () => {
        expect(setGroup(tree, [0], true)[0]).toEqual({ label: 'Home', items: [] });
        expect(setGroup(tree, [1], false)[1]).toEqual({ label: 'Reports', target: '' });
    });
});
