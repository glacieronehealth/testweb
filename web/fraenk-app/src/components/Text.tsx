import "./Text.scss"
import type { ReactNode } from 'react';
import { useStores } from '../stores/RootStore';
import { observer } from 'mobx-react-lite';
import type { TreeNode } from '../interfaces/TreeNode.tsx';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import type { ControlHandlers } from '../interfaces/ControlHandlers.ts';
import { Pencil, Trash2 } from './icons';

function valueOf(node: TreeNode): string {
    return String(node.props?.value ?? "");
}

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

function renderProduction(node: TreeNode) {
    return <div className="text">{valueOf(node)}</div>;
}

function renderDev(node: TreeNode, controls: ReactNode) {
    return <div className="devText">{valueOf(node)}{controls}</div>;
}

function renderDevEditing(node: TreeNode, controls: ReactNode) {
    return <div className="devTextEditing">{valueOf(node)}{controls}</div>;
}

const Text = observer(({ node }: NodeComponentProps) => {

    const { contentStore } = useStores();
    const { editorStore } = useStores();
    const { modeStore } = useStores();

    if (modeStore.isProduction()) {
        return renderProduction(node);
    }

    const controls = renderControls({
        onEdit: () => editorStore.toggleEditing(node.id),
        onDelete: () => contentStore.removeNode(node.id),
    });

    return editorStore.isEditing(node.id)
        ? renderDevEditing(node, controls)
        : renderDev(node, controls);
});

export default Text;
