/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import { parseNodeStyle, styleAttributes, withStyleOption } from './nodeStyle.ts';

describe('parseNodeStyle', () => {
    it('keeps valid options and drops everything else', () => {
        expect(parseNodeStyle({ bg: 'accent', padding: 'm', color: 'red', margin: 3, extra: 'x' }))
            .toEqual({ bg: 'accent', padding: 'm' });
    });

    it('survives non-objects', () => {
        expect(parseNodeStyle(undefined)).toEqual({});
        expect(parseNodeStyle('accent')).toEqual({});
        expect(parseNodeStyle(null)).toEqual({});
    });
});

describe('withStyleOption', () => {
    it('sets, replaces and removes an option without mutating', () => {
        const base = { bg: 'dark' } as const;
        expect(withStyleOption(base, 'padding', 'l')).toEqual({ bg: 'dark', padding: 'l' });
        expect(withStyleOption(base, 'bg', 'light')).toEqual({ bg: 'light' });
        expect(withStyleOption(base, 'bg', undefined)).toEqual({});
        expect(base).toEqual({ bg: 'dark' });
    });

    it('ignores invalid values', () => {
        expect(withStyleOption({}, 'bg', 'pink')).toEqual({});
    });
});

describe('styleAttributes', () => {
    it('is empty without style', () => {
        expect(styleAttributes({})).toEqual({ classNames: [], vars: {} });
    });

    it('derives the text colour from the background unless set explicitly', () => {
        expect(styleAttributes({ bg: 'dark' }).vars['--node-color']).toBe('var(--pal-dark-on)');
        expect(styleAttributes({ bg: 'dark', color: 'light' }).vars['--node-color']).toBe('var(--pal-light)');
    });

    it('maps spacing and alignment to custom properties', () => {
        const { classNames, vars } = styleAttributes({ padding: 'xl', margin: 's', valign: 'bottom' });
        expect(classNames).toEqual(['node--padding', 'node--margin', 'node--valign']);
        expect(vars).toEqual({ '--node-padding': 'var(--space-xl)', '--node-margin': 'var(--space-s)', '--node-valign': 'flex-end' });
    });
});
