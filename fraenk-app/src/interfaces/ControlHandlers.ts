// Controls shown while a component is NOT being edited.
export interface ControlHandlers {
    onEdit: () => void;
    onDelete: () => void;
}

// Controls shown while a component is being edited.
export interface EditControlHandlers {
    onSave: () => void;
    onCancel: () => void;
    onDelete: () => void;
}
