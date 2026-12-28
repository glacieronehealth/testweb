/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './AddNode.scss';
import './controls.scss';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useContentStore, useStores } from '../stores/StoreContext.ts';
import type { NodeType, TreeNode } from '../interfaces/TreeNode.ts';
import { acceptsChild } from '../tree/treeOperations.ts';
import ControlButton from './ControlButton.tsx';
import { CONTROL_ICON_SIZE, Plus, X } from './icons';
import { addableTypes } from './nodeRegistry.ts';

// Appends a new node of a user-chosen type to the container `parent`.
// Disabled while a node is being edited, because saving would also persist its pending edits.
const AddNode = observer(({ parent }: { parent: TreeNode }) => {
    const { editorStore } = useStores();
    const contentStore = useContentStore();
    const [picking, setPicking] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const disabled = editorStore.isEditingAny || contentStore.saving;

    const add = (type: NodeType) => {
        setPicking(false);
        setError(null);
        void contentStore.addNodeAndSave(parent.id, type).then((id) => {
            if (id === null) setError(contentStore.saveError ?? 'The component could not be added');
        });
    };

    return (
        <div className="addNode">
            {error && <span className="saveError" role="alert">Adding failed: {error}</span>}
            {picking && !disabled ? (
                <>
                    {addableTypes().filter(({ type }) => acceptsChild(parent.type, type)).map(({ type, label }) => (
                        <button key={type} type="button" className="addNodeChoice" onClick={() => { add(type); }}>
                            {label}
                        </button>
                    ))}
                    <ControlButton title="Cancel" icon={<X size={CONTROL_ICON_SIZE} />} onClick={() => { setPicking(false); }} />
                </>
            ) : (
                <ControlButton title="Add component" icon={<Plus size={CONTROL_ICON_SIZE} />} disabled={disabled} onClick={() => { setPicking(true); }} />
            )}
        </div>
    );
});

export default AddNode;
