import { describe, expect, it } from 'vitest';
import { addableTypes, componentFor, registerNodeType } from './nodeRegistry.ts';

const Dummy = () => null;

describe('nodeRegistry', () => {
    it('knows only registered types', () => {
        expect(componentFor('list')).toBeUndefined();
        registerNodeType('list', { component: Dummy, label: 'List' });
        expect(componentFor('list')).toBe(Dummy);
    });

    it('offers registered types in the order of NODE_TYPES, regardless of registration order', () => {
        registerNodeType('text', { component: Dummy, label: 'Text' });
        registerNodeType('section', { component: Dummy, label: 'Section' });
        expect(addableTypes().map((entry) => entry.type)).toEqual(['section', 'text', 'list']);
    });
});
