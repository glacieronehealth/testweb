// State and actions that the generic node frame needs to offer its controls.
export interface NodeActions {
    isEditing: boolean;
    // False for the root node, which cannot be deleted.
    canRemove: boolean;
    saving: boolean;
    saveError: string | null;
    // Changes whenever the content is restored, so editors re-initialise.
    revision: number;
    edit: () => void;
    save: () => void;
    cancel: () => void;
    remove: () => void;
}
