import './controls.scss';
import type { ReactNode } from 'react';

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

export default ControlButton;
