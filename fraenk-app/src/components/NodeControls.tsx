import './controls.scss';
import type { NodeActions } from '../interfaces/NodeActions.ts';
import ControlButton from './ControlButton.tsx';
import { CONTROL_ICON_SIZE, Pencil, Save, Trash2, X } from './icons';

interface NodeControlsProps {
    actions: NodeActions;
    // Whether the node has an editor (otherwise there is nothing to edit).
    canEdit: boolean;
}

const NodeControls = ({ actions, canEdit }: NodeControlsProps) => {
    const { isEditing, saving, saveError } = actions;

    if (!canEdit && !actions.canRemove) return null;

    return (
        <div className="nodeControls">
            {isEditing && saveError && <span className="saveError" role="alert">Save failed: {saveError}</span>}
            {canEdit && (isEditing ? (
                <>
                    <ControlButton title="Save" icon={<Save size={CONTROL_ICON_SIZE} />} disabled={saving} onClick={actions.save} />
                    <ControlButton title="Cancel" icon={<X size={CONTROL_ICON_SIZE} />} disabled={saving} onClick={actions.cancel} />
                </>
            ) : (
                <ControlButton title="Edit" icon={<Pencil size={CONTROL_ICON_SIZE} />} onClick={actions.edit} />
            ))}
            {actions.canRemove && (
                <ControlButton title="Delete" icon={<Trash2 size={CONTROL_ICON_SIZE} />} disabled={isEditing && saving} onClick={actions.remove} />
            )}
        </div>
    );
};

export default NodeControls;
