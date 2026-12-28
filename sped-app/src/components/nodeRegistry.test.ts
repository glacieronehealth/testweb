/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { addableTypes, componentFor, registerNodeType } from './nodeRegistry.ts';

const Dummy = () => null;

describe('nodeRegistry', () => {
    it('knows only registered types', () => {
        expect(componentFor('image')).toBeUndefined();
        registerNodeType('image', { component: Dummy, label: 'Image' });
        expect(componentFor('image')).toBe(Dummy);
    });

    it('offers registered types in the order of NODE_TYPES, regardless of registration order', () => {
        registerNodeType('text', { component: Dummy, label: 'Text' });
        registerNodeType('section', { component: Dummy, label: 'Section' });
        expect(addableTypes().map((entry) => entry.type)).toEqual(['section', 'text', 'image']);
    });
});
