/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { TreeNode } from '../interfaces/TreeNode.ts';
import { newId } from '../utils/newId.ts';

// A panel is a grid: `props.columns` are the relative column widths (e.g. [1, 4, 1] = 1:4:1),
// `props.rows` the number of rows. All rows share the same columns. Its children are
// the cells in row-major order, so there are always columns.length * rows of them.

export const MIN_COLUMNS = 2;
export const MAX_COLUMNS = 4;
export const MAX_RATIO = 12;
export const MIN_ROWS = 1;
export const MAX_ROWS = 4;

export const DEFAULT_COLUMNS = [1, 1];
export const DEFAULT_ROWS = 1;

function isRatio(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_RATIO;
}

export function isValidColumns(columns: unknown): columns is number[] {
    return Array.isArray(columns)
        && columns.length >= MIN_COLUMNS && columns.length <= MAX_COLUMNS
        && columns.every(isRatio);
}

export function isValidRows(rows: unknown): rows is number {
    return typeof rows === 'number' && Number.isInteger(rows) && rows >= MIN_ROWS && rows <= MAX_ROWS;
}

// Content is user data: fall back to the defaults instead of trusting the props blindly.
export function panelColumns(panel: TreeNode): number[] {
    const columns = panel.props?.columns;
    return isValidColumns(columns) ? columns : DEFAULT_COLUMNS;
}

export function panelRows(panel: TreeNode): number {
    const rows = panel.props?.rows;
    return isValidRows(rows) ? rows : DEFAULT_ROWS;
}

// Parses user input like "1:4:1" (also separated by commas or spaces). Null if invalid.
export function parseColumns(text: string): number[] | null {
    const columns = text.trim().split(/[\s:,]+/).map(Number);
    return isValidColumns(columns) ? columns : null;
}

function newCell(): TreeNode {
    return { id: newId(), type: 'cell', children: [] };
}

// Gives the panel a new grid size and adjusts its cells. Cells keep their (row, column)
// position. Cells that no longer fit are not deleted: their content is appended to the
// nearest remaining cell (same row/column, clamped to the new grid).
export function applyPanelLayout(panel: TreeNode, columns: number[], rows: number): boolean {
    if (panel.type !== 'panel' || !isValidColumns(columns) || !isValidRows(rows)) return false;

    const oldColumnCount = panelColumns(panel).length;
    const columnCount = columns.length;
    const cells: (TreeNode | undefined)[] = Array.from({ length: columnCount * rows }, () => undefined);
    const overflow: { cell: TreeNode; target: number }[] = [];

    (panel.children ?? []).forEach((cell, index) => {
        const row = Math.floor(index / oldColumnCount);
        const column = index % oldColumnCount;
        if (row < rows && column < columnCount) {
            cells[row * columnCount + column] = cell;
        } else {
            overflow.push({ cell, target: Math.min(row, rows - 1) * columnCount + Math.min(column, columnCount - 1) });
        }
    });

    for (const { cell, target } of overflow) {
        const receiver = cells[target] ?? newCell();
        receiver.children = [...(receiver.children ?? []), ...(cell.children ?? [])];
        cells[target] = receiver;
    }

    panel.children = cells.map((cell) => cell ?? newCell());
    panel.props = { ...panel.props, columns, rows };
    return true;
}
