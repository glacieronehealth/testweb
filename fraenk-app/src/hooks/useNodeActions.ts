import { useStores } from '../stores/StoreContext.ts';
import type { TreeNode } from '../interfaces/TreeNode.ts';
import type { NodeActions } from '../interfaces/NodeActions.ts';

// Edit-lifecycle actions of one node (edit, save, cancel, delete), shared by all node components.
export function useNodeActions(node: TreeNode): NodeActions {
    const { contentStore, editorStore } = useStores();

    return {
        isEditing: editorStore.isEditing(node.id),
        canRemove: !contentStore.isRoot(node.id),
        saving: contentStore.saving,
        saveError: contentStore.saveError,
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
            void contentStore.removeNodeAndSave(node.id);
        },
    };
}
