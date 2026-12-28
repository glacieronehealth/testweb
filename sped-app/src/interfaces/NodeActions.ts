/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { MoveKind } from './TreeNode.ts';

// State and actions that the generic node frame needs to offer its controls.
export interface NodeActions {
    isEditing: boolean;
    // Fixed nodes (the root, panel cells) can neither be deleted nor moved.
    isFixed: boolean;
    saving: boolean;
    // Why the last save or structural change of this node failed, if it did.
    error: string | null;
    // Changes whenever the content is restored, so editors re-initialise.
    revision: number;
    edit: () => void;
    save: () => void;
    cancel: () => void;
    remove: () => void;
    // False if the move is impossible, or if it must not happen right now (e.g. another node is being edited).
    canMove: (kind: MoveKind) => boolean;
    move: (kind: MoveKind) => void;
}
