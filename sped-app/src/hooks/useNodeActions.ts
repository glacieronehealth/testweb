/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { useState } from 'react';
import { useContentStore, useStores } from '../stores/StoreContext.ts';
import type { MoveKind, TreeNode } from '../interfaces/TreeNode.ts';
import type { NodeActions } from '../interfaces/NodeActions.ts';

// Edit-lifecycle and structural actions of one node, shared by all node components.
// Structural changes are saved immediately, so they are not allowed while any node is being
// edited: saving would also persist its pending edits.
export function useNodeActions(node: TreeNode): NodeActions {
    const { editorStore } = useStores();
    const contentStore = useContentStore();
    const [actionError, setActionError] = useState<string | null>(null);

    const isEditing = editorStore.isEditing(node.id);

    const persist = (change: Promise<boolean>) => {
        setActionError(null);
        void change.then((ok) => {
            if (!ok) setActionError(contentStore.saveError ?? 'The change could not be saved');
        });
    };

    return {
        isEditing,
        isFixed: contentStore.isFixed(node.id),
        saving: contentStore.saving,
        error: isEditing ? contentStore.saveError : actionError,
        revision: contentStore.revision,
        edit: () => { editorStore.toggleEditing(node.id); },
        save: () => {
            void contentStore.save().then((ok) => {
                if (ok) editorStore.deselect();
            });
        },
        cancel: () => {
            contentStore.cancelChanges();
            editorStore.deselect();
        },
        remove: () => {
            if (!window.confirm('Delete this component? This is saved immediately.')) return;
            editorStore.deselect();
            persist(contentStore.removeNodeAndSave(node.id));
        },
        canMove: (kind: MoveKind) =>
            !editorStore.isEditingAny && !contentStore.saving && contentStore.canMove(node.id, kind),
        move: (kind: MoveKind) => { persist(contentStore.moveAndSave(node.id, kind)); },
    };
}
