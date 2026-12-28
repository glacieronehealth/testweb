/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { isValidPageId } from '../pages/pageId.ts';

// Pure logic of the `menu` node: items are kept as a nested array in the node's `items` prop.
// An item with an `items` array is a group (it only opens its sub-items); any other item links to a page.
// Paths address an item by its indices from the top level, e.g. [1, 0] = first sub-item of the second item.

export interface MenuItem {
    label: string;
    target?: string;
    hidden?: boolean;
    items?: MenuItem[];
}

export type MenuPath = number[];

// Sanity bound for nesting; deeper input is cut off.
export const MAX_MENU_DEPTH = 5;

function parseItem(raw: unknown, depth: number): MenuItem | null {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
    const { label, target, hidden, items } = raw as Record<string, unknown>;
    if (typeof label !== 'string' || label.trim() === '') return null;
    const base: MenuItem = hidden === true ? { label, hidden: true } : { label };
    if (Array.isArray(items)) {
        return { ...base, items: depth < MAX_MENU_DEPTH ? parseMenuItems(items, depth + 1) : [] };
    }
    return isValidPageId(target) ? { ...base, target } : null;
}

// Lenient reading of stored data for rendering: malformed items are dropped, never thrown on.
export function parseMenuItems(raw: unknown, depth = 1): MenuItem[] {
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((entry) => {
        const item = parseItem(entry, depth);
        return item ? [item] : [];
    });
}

export function countItems(items: MenuItem[]): number {
    return items.reduce((sum, item) => sum + 1 + countItems(item.items ?? []), 0);
}

// What a visitor sees: hidden items (with their subtrees) and groups left empty are removed.
// Authors (dev mode) see everything.
export function visibleItems(items: MenuItem[], showHidden: boolean): MenuItem[] {
    if (showHidden) return items;
    return items.flatMap((item) => {
        if (item.hidden) return [];
        if (!item.items) return [item];
        const children = visibleItems(item.items, false);
        return children.length > 0 ? [{ ...item, items: children }] : [];
    });
}

// --- Editing: immutable operations on the raw item list (which may contain unfinished items) ---

function listAt(items: MenuItem[], path: MenuPath): MenuItem[] | null {
    let list = items;
    for (const index of path) {
        const next = list[index]?.items;
        if (!next) return null;
        list = next;
    }
    return list;
}

// Replaces the list found at `parent` by `change(list)`; returns the input if the path is invalid.
function changeList(items: MenuItem[], parent: MenuPath, change: (list: MenuItem[]) => MenuItem[]): MenuItem[] {
    if (parent.length === 0) return change(items);
    const [index, ...rest] = parent;
    const item = items[index] as MenuItem | undefined;
    const children = item?.items;
    if (!children) return items;
    return items.map((entry, i) => (i === index ? { ...item, items: changeList(children, rest, change) } : entry));
}

export function newMenuItem(): MenuItem {
    return { label: 'New item', target: '' };
}

export function addItem(items: MenuItem[], parent: MenuPath, item: MenuItem = newMenuItem()): MenuItem[] {
    if (!listAt(items, parent) || parent.length >= MAX_MENU_DEPTH) return items;
    return changeList(items, parent, (list) => [...list, item]);
}

export function removeItem(items: MenuItem[], path: MenuPath): MenuItem[] {
    const parent = path.slice(0, -1);
    const index = path[path.length - 1];
    return changeList(items, parent, (list) => list.filter((_, i) => i !== index));
}

export function updateItem(items: MenuItem[], path: MenuPath, patch: Partial<MenuItem>): MenuItem[] {
    const parent = path.slice(0, -1);
    const index = path[path.length - 1];
    return changeList(items, parent, (list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
}

// Swaps the item with its neighbour; out-of-range moves change nothing.
export function moveItem(items: MenuItem[], path: MenuPath, delta: -1 | 1): MenuItem[] {
    const parent = path.slice(0, -1);
    const index = path[path.length - 1];
    return changeList(items, parent, (list) => {
        const other = index + delta;
        if (!list[index] || !list[other]) return list;
        const copy = [...list];
        [copy[index], copy[other]] = [copy[other], copy[index]];
        return copy;
    });
}

// Switches an item between link and group. Going back to a link drops the sub-items.
export function setGroup(items: MenuItem[], path: MenuPath, group: boolean): MenuItem[] {
    const parent = path.slice(0, -1);
    const index = path[path.length - 1];
    return changeList(items, parent, (list) =>
        list.map((item, i) => {
            if (i !== index) return item;
            const base: MenuItem = item.hidden ? { label: item.label, hidden: true } : { label: item.label };
            return group ? { ...base, items: item.items ?? [] } : { ...base, target: '' };
        }),
    );
}
