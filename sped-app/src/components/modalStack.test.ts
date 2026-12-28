/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { createModalStack } from './modalStack.ts';

describe('modalStack', () => {
    it('reports only the most recently opened modal as top', () => {
        const stack = createModalStack();
        stack.push(1);
        stack.push(2);
        expect(stack.isTop(1)).toBe(false);
        expect(stack.isTop(2)).toBe(true);
    });

    it('hands the top position back when the upper modal closes', () => {
        const stack = createModalStack();
        stack.push(1);
        stack.push(2);
        stack.remove(2);
        expect(stack.isTop(1)).toBe(true);
        expect(stack.size).toBe(1);
    });

    it('is empty without modals and ignores unknown ids and duplicate pushes', () => {
        const stack = createModalStack();
        expect(stack.isTop(1)).toBe(false);
        stack.remove(7);
        stack.push(1);
        stack.push(1);
        expect(stack.size).toBe(1);
    });
});
