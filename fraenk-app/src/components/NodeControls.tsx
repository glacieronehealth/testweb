import './NodeFrame.scss';
import type { ReactNode } from 'react';
import type { NodeActions } from '../interfaces/NodeActions.ts';
import { Pencil, Save, Trash2, X } from './icons';

const ICON_SIZE = 14;

interface ControlButtonProps {
    title: string;
    icon: ReactNode;
    disabled?: boolean;
    onClick: () => void;
}

const ControlButton = ({ title, icon, disabled, onClick }: ControlButtonProps) => (
    <button type="button" className="control" title={title} disabled={disabled} onClick={onClick}>
        {icon}
    </button>
);

const NodeControls = ({ actions }: { actions: NodeActions }) => {
    const { isEditing, saving, saveError } = actions;

    return (
        <div className="nodeControls">
            {isEditing && saveError && <span className="saveError" role="alert">Save failed: {saveError}</span>}
            {isEditing ? (
                <>
                    <ControlButton title="Save" icon={<Save size={ICON_SIZE} />} disabled={saving} onClick={actions.save} />
                    <ControlButton title="Cancel" icon={<X size={ICON_SIZE} />} disabled={saving} onClick={actions.cancel} />
                </>
            ) : (
                <ControlButton title="Edit" icon={<Pencil size={ICON_SIZE} />} onClick={actions.edit} />
            )}
            <ControlButton title="Delete" icon={<Trash2 size={ICON_SIZE} />} disabled={isEditing && saving} onClick={actions.remove} />
        </div>
    );
};

export default NodeControls;
