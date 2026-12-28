/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { describe, expect, it } from 'vitest';
import type { TreeNode } from '../interfaces/TreeNode.ts';
import { createNode } from './createNode.ts';
import { applyPanelLayout, panelColumns, panelRows, parseColumns } from './panelLayout.ts';

const text = (id: string): TreeNode => ({ id, type: 'text' });

// Marks each cell with its text child so positions can be checked.
function filledPanel(columns: number[], rows: number): TreeNode {
    const panel = createNode('panel');
    applyPanelLayout(panel, columns, rows);
    panel.children?.forEach((cell, index) => { cell.children = [text(`t${String(index)}`)]; });
    return panel;
}

const contents = (panel: TreeNode) => (panel.children ?? []).map((cell) => (cell.children ?? []).map((c) => c.id));

describe('parseColumns', () => {
    it('accepts colon, comma and space separated ratios', () => {
        expect(parseColumns('1:4:1')).toEqual([1, 4, 1]);
        expect(parseColumns(' 2, 4 ')).toEqual([2, 4]);
        expect(parseColumns('1 5')).toEqual([1, 5]);
    });

    it('rejects invalid input', () => {
        for (const bad of ['', '3', '1:2:3:4:5', '0:1', '1:13', '1.5:2', 'a:b', '1::2:']) {
            expect(parseColumns(bad), bad).toBeNull();
        }
    });
});

describe('createNode panel', () => {
    it('starts with 1:1 and one row of two empty cells', () => {
        const panel = createNode('panel');
        expect(panelColumns(panel)).toEqual([1, 1]);
        expect(panelRows(panel)).toBe(1);
        expect(panel.children?.map((cell) => cell.type)).toEqual(['cell', 'cell']);
    });
});

describe('applyPanelLayout', () => {
    it('adds rows and keeps existing cells in place', () => {
        const panel = filledPanel([1, 1], 1);
        expect(applyPanelLayout(panel, [1, 1], 2)).toBe(true);
        expect(contents(panel)).toEqual([['t0'], ['t1'], [], []]);
    });

    it('keeps cell positions when a column is added', () => {
        const panel = filledPanel([1, 1], 2);
        applyPanelLayout(panel, [1, 2, 1], 2);
        expect(contents(panel)).toEqual([['t0'], ['t1'], [], ['t2'], ['t3'], []]);
    });

    it('merges the content of removed cells into the nearest remaining cell', () => {
        const panel = filledPanel([1, 1, 1], 2);
        applyPanelLayout(panel, [1, 1], 1);
        expect(contents(panel)).toEqual([['t0', 't3'], ['t1', 't2', 't4', 't5']]);
        expect(panel.props).toEqual({ columns: [1, 1], rows: 1 });
    });

    it('rejects invalid layouts and non-panels without changing anything', () => {
        const panel = filledPanel([1, 1], 1);
        expect(applyPanelLayout(panel, [1], 1)).toBe(false);
        expect(applyPanelLayout(panel, [1, 1], 5)).toBe(false);
        expect(applyPanelLayout(text('x'), [1, 1], 1)).toBe(false);
        expect(contents(panel)).toEqual([['t0'], ['t1']]);
    });
});
