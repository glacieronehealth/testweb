/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
// Open modals in opening order; only the topmost one reacts to Escape and Tab.
export interface ModalStack {
    push: (id: number) => void;
    remove: (id: number) => void;
    isTop: (id: number) => boolean;
    readonly size: number;
}

export function createModalStack(): ModalStack {
    let ids: number[] = [];
    return {
        push: (id) => { ids = [...ids.filter((other) => other !== id), id]; },
        remove: (id) => { ids = ids.filter((other) => other !== id); },
        isTop: (id) => ids.length > 0 && ids[ids.length - 1] === id,
        get size() { return ids.length; },
    };
}

export const modalStack = createModalStack();
