import type { MoveKind } from './TreeNode.ts';

// State and actions that the generic node frame needs to offer its controls.
export interface NodeActions {
    isEditing: boolean;
    // The root node can neither be deleted nor moved.
    isRoot: boolean;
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
