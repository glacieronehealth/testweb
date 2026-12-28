/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './NodeFrame.scss';
import { Fragment, Suspense } from 'react';
import type { ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { useNodeActions } from '../hooks/useNodeActions.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import NodeControls from './NodeControls.tsx';
import ControlButton from './ControlButton.tsx';
import Modal from './Modal.tsx';
import { CONTROL_ICON_SIZE, Save, X } from './icons.ts';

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

    const frameClass = (modifier?: string) =>
        ['node', container && 'node--container', modifier].filter(Boolean).join(' ');

    if (modeStore.isProduction()) {
        return <div className={frameClass()}>{children}</div>;
    }

    if (actions.isEditing && editor && presentation === 'modal') {
        // The content stays visible behind the modal and follows the edits live.
        return (
            <div className={frameClass('node--editing')}>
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
                        <Fragment key={`${node.id}-${String(actions.revision)}`}>{editor}</Fragment>
                    </Suspense>
                </Modal>
            </div>
        );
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
