import "./Text.scss"
import { Suspense, lazy } from 'react';
import type { ReactNode } from 'react';
import { useStores } from '../stores/RootStore';
import { observer } from 'mobx-react-lite';
import type { TreeNode } from '../interfaces/TreeNode.tsx';
import { valueOf } from '../interfaces/TreeNode.tsx';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import type { ControlHandlers, EditControlHandlers } from '../interfaces/ControlHandlers.ts';
import { Pencil, Save, Trash2, X } from './icons';

// Loaded on demand: the editor is only needed in dev mode, never in production.
const TextEditing = lazy(() => import('./TextEditing.tsx'));

function renderControls(handlers: ControlHandlers) {
    return (
        <div className="textControls">
            <button type="button" className="control" title="Edit" onClick={handlers.onEdit}>
                <Pencil size={14} />
            </button>
            <button type="button" className="control" title="Delete" onClick={handlers.onDelete}>
                <Trash2 size={14} />
            </button>
        </div>
    );
}

function renderEditControls(handlers: EditControlHandlers, saving: boolean, error: string | null) {
    return (
        <div className="textControls">
            {error && <span className="saveError" role="alert">Save failed: {error}</span>}
            <button type="button" className="control" title="Save" disabled={saving} onClick={handlers.onSave}>
                <Save size={14} />
            </button>
            <button type="button" className="control" title="Cancel" disabled={saving} onClick={handlers.onCancel}>
                <X size={14} />
            </button>
            <button type="button" className="control" title="Delete" disabled={saving} onClick={handlers.onDelete}>
                <Trash2 size={14} />
            </button>
        </div>
    );
}

function renderValue(node: TreeNode) {
    return <div className="textValue" dangerouslySetInnerHTML={{ __html: valueOf(node) }} />;
}

function renderProduction(node: TreeNode) {
    return <div className="text">{renderValue(node)}</div>;
}

function renderDev(node: TreeNode, controls: ReactNode) {
    return <div className="devText">{renderValue(node)}{controls}</div>;
}

function renderDevEditing(node: TreeNode, controls: ReactNode, revision: number) {
    return (
        <div className="devTextEditing">
            <Suspense fallback={renderValue(node)}>
                <TextEditing key={`${node.id}-${String(revision)}`} node={node} />
            </Suspense>
            {controls}
        </div>
    );
}

const Text = observer(({ node }: NodeComponentProps) => {

    const { contentStore } = useStores();
    const { editorStore } = useStores();
    const { modeStore } = useStores();

    if (modeStore.isProduction()) {
        return renderProduction(node);
    }

    const deleteNode = () => {
        if (!window.confirm('Delete this component? This is saved immediately.')) return;
        editorStore.deselect();
        void contentStore.removeNodeAndSave(node.id);
    };

    if (editorStore.isEditing(node.id)) {
        const controls = renderEditControls({
            onSave: () => {
                void contentStore.save().then((ok) => {
                    if (ok) editorStore.deselect();
                });
            },
            onCancel: () => {
                contentStore.cancelChanges();
                editorStore.deselect();
            },
            onDelete: deleteNode,
        }, contentStore.saving, contentStore.saveError);
        return renderDevEditing(node, controls, contentStore.revision);
    }

    const controls = renderControls({
        onEdit: () => { editorStore.toggleEditing(node.id); },
        onDelete: deleteNode,
    });
    return renderDev(node, controls);
});

export default Text;
