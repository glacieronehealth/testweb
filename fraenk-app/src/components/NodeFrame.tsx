import './NodeFrame.scss';
import { Fragment, Suspense } from 'react';
import type { ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { useNodeActions } from '../hooks/useNodeActions.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import NodeControls from './NodeControls.tsx';

interface NodeFrameProps extends NodeComponentProps {
    // The read-only rendering of the node (used in all modes).
    children: ReactNode;
    // Optional editor, shown instead of `children` while the node is being edited (dev mode only).
    editor?: ReactNode;
    // Marks nodes that only group other nodes (e.g. sections).
    container?: boolean;
}

// Generic frame around every node component: owns the mode check and the edit controls,
// so node components only describe how their content looks and how it is edited.
const NodeFrame = observer(({ node, children, editor, container = false }: NodeFrameProps) => {
    const { modeStore } = useStores();
    const actions = useNodeActions(node);

    const frameClass = (modifier?: string) =>
        ['node', container && 'node--container', modifier].filter(Boolean).join(' ');

    if (modeStore.isProduction()) {
        return <div className={frameClass()}>{children}</div>;
    }

    if (actions.isEditing && editor) {
        return (
            <div className={frameClass('node--editing')}>
                <Suspense fallback={children}>
                    <Fragment key={`${node.id}-${String(actions.revision)}`}>{editor}</Fragment>
                </Suspense>
                <NodeControls actions={actions} canEdit />
            </div>
        );
    }

    return (
        <div className={frameClass('node--dev')}>
            {children}
            <NodeControls actions={actions} canEdit={editor !== undefined} />
        </div>
    );
});

export default NodeFrame;
