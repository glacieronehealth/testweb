import "./Text.scss"
import { useStores } from '../stores/RootStore';
import { observer } from 'mobx-react-lite';
import type { TreeNode } from '../interfaces/TreeNode.tsx';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';

function valueOf(node: TreeNode): string {
    return String(node.props?.value ?? "");
}

function renderProduction(node: TreeNode) {
    return <div className="text">{valueOf(node)}</div>;
}

function renderDev(node: TreeNode) {
    return <div className="devText">{valueOf(node)}</div>;
}

function renderDevEditing(node: TreeNode) {
    return <div className="devTextEditing">{valueOf(node)}</div>;
}

const Text = observer(({ node }: NodeComponentProps) => {

    const { editorStore } = useStores();
    const { modeStore } = useStores();

    if (modeStore.isProduction()) {
        return renderProduction(node);
    }

    return editorStore.isEditing(node.id)
        ? renderDevEditing(node)
        : renderDev(node);
});

export default Text;
