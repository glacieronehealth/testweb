/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { NODE_TYPES } from '../interfaces/TreeNode.ts';
import { createNode } from './createNode.ts';

describe('createNode', () => {
    it('creates unique, uuid-shaped ids', () => {
        const ids = new Set(Array.from({ length: 50 }, () => createNode('text').id));
        expect(ids.size).toBe(50);
        expect([...ids][0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    it('gives containers an empty child list and leaf nodes none', () => {
        expect(createNode('section').children).toEqual([]);
        expect(createNode('text').children).toBeUndefined();
    });

    it('starts text nodes with placeholder text', () => {
        expect(String(createNode('text').props?.value)).toContain('Lorem ipsum');
    });

    it('can create every known node type', () => {
        for (const type of NODE_TYPES) {
            expect(createNode(type).type).toBe(type);
        }
    });
});
