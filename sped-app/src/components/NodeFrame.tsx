/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './NodeFrame.scss';
import { Fragment, Suspense, lazy } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { useNodeActions } from '../hooks/useNodeActions.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import NodeControls from './NodeControls.tsx';
import ControlButton from './ControlButton.tsx';
import Modal from './Modal.tsx';
import { styleOptionsFor } from './nodeRegistry.ts';
import { parseNodeStyle, styleAttributes } from '../style/nodeStyle.ts';
import { CONTROL_ICON_SIZE, Save, X } from './icons.ts';

// Dev-only, so it is split out of the production bundle.
const NodeStyleEditing = lazy(() => import('./NodeStyleEditing.tsx'));

interface NodeFrameProps extends NodeComponentProps {
    // The read-only rendering of the node (used in all modes).
    children: ReactNode;
    // Optional editor, shown while the node is being edited (dev mode only), by default in a modal.
    editor?: ReactNode;
    // Marks nodes that only group other nodes (e.g. sections).
    container?: boolean;
    // Where the editor is shown: in a modal above the page (default) or in place of the content.
    presentation?: 'modal' | 'inline';
}

// Generic frame around every node component: owns the mode check and the edit controls,
// so node components only describe how their content looks and how it is edited.
const NodeFrame = observer(({ node, children, editor, container = false, presentation = 'modal' }: NodeFrameProps) => {
    const { modeStore } = useStores();
    const actions = useNodeActions(node);

    const styleOptions = styleOptionsFor(node.type);
    const { classNames, vars } = styleAttributes(parseNodeStyle(node.props?.style));
    const styleVars = vars as CSSProperties;
    const canEdit = editor !== undefined || styleOptions.length > 0;

    const frameClass = (modifier?: string) =>
        ['node', container && 'node--container', modifier, ...classNames].filter(Boolean).join(' ');

    if (modeStore.isProduction()) {
        return <div className={frameClass()} style={styleVars}>{children}</div>;
    }

    // The node's own editor (if any) followed by the style options.
    const editing = (
        <Fragment key={`${node.id}-${String(actions.revision)}`}>
            {editor}
            {styleOptions.length > 0 && <NodeStyleEditing node={node} options={styleOptions} />}
        </Fragment>
    );

    if (actions.isEditing && canEdit && presentation === 'modal') {
        // The content stays visible behind the modal and follows the edits live.
        return (
            <div className={frameClass('node--editing')} style={styleVars}>
                {children}
                <Modal
                    title={`Edit ${node.type}`}
                    onClose={() => { if (!actions.saving) actions.cancel(); }}
                    footer={
                        <>
                            {actions.error && <span className="saveError" role="alert">Failed: {actions.error}</span>}
                            <ControlButton title="Save" icon={<Save size={CONTROL_ICON_SIZE} />} disabled={actions.saving} onClick={actions.save} />
                            <ControlButton title="Cancel" icon={<X size={CONTROL_ICON_SIZE} />} disabled={actions.saving} onClick={actions.cancel} />
                        </>
                    }
                >
                    <Suspense fallback={<span>Loading…</span>}>
                        {editing}
                    </Suspense>
                </Modal>
            </div>
        );
    }

    if (actions.isEditing && canEdit) {
        return (
            <div className={frameClass('node--editing')} style={styleVars}>
                <Suspense fallback={children}>
                    {editing}
                </Suspense>
                <NodeControls actions={actions} canEdit />
            </div>
        );
    }

    return (
        <div className={frameClass('node--dev')} style={styleVars}>
            {children}
            <NodeControls actions={actions} canEdit={canEdit} />
        </div>
    );
});

export default NodeFrame;
