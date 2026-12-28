/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './controls.scss';
import type { ReactNode } from 'react';
import type { MoveKind } from '../interfaces/TreeNode.ts';
import type { NodeActions } from '../interfaces/NodeActions.ts';
import ControlButton from './ControlButton.tsx';
import { ArrowDown, ArrowUp, CONTROL_ICON_SIZE, IndentDecrease, IndentIncrease, Pencil, Save, Trash2, X } from './icons';

interface NodeControlsProps {
    actions: NodeActions;
    // Whether the node has an editor (otherwise there is nothing to edit).
    canEdit: boolean;
}

const MOVE_BUTTONS: { kind: MoveKind; title: string; icon: ReactNode }[] = [
    { kind: 'up', title: 'Move up', icon: <ArrowUp size={CONTROL_ICON_SIZE} /> },
    { kind: 'down', title: 'Move down', icon: <ArrowDown size={CONTROL_ICON_SIZE} /> },
    { kind: 'outdent', title: 'Move out of the parent', icon: <IndentDecrease size={CONTROL_ICON_SIZE} /> },
    { kind: 'indent', title: 'Move into the previous component', icon: <IndentIncrease size={CONTROL_ICON_SIZE} /> },
];

const NodeControls = ({ actions, canEdit }: NodeControlsProps) => {
    const { isEditing, isFixed, saving, error } = actions;

    if (!canEdit && isFixed) return null;

    return (
        <div className="nodeControls">
            {error && <span className="saveError" role="alert">Failed: {error}</span>}
            {!isEditing && !isFixed && MOVE_BUTTONS.map(({ kind, title, icon }) => (
                <ControlButton key={kind} title={title} icon={icon} disabled={!actions.canMove(kind)} onClick={() => { actions.move(kind); }} />
            ))}
            {canEdit && (isEditing ? (
                <>
                    <ControlButton title="Save" icon={<Save size={CONTROL_ICON_SIZE} />} disabled={saving} onClick={actions.save} />
                    <ControlButton title="Cancel" icon={<X size={CONTROL_ICON_SIZE} />} disabled={saving} onClick={actions.cancel} />
                </>
            ) : (
                <ControlButton title="Edit" icon={<Pencil size={CONTROL_ICON_SIZE} />} onClick={actions.edit} />
            ))}
            {!isFixed && (
                <ControlButton title="Delete" icon={<Trash2 size={CONTROL_ICON_SIZE} />} disabled={isEditing && saving} onClick={actions.remove} />
            )}
        </div>
    );
};

export default NodeControls;
