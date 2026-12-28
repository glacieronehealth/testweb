/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Modal.scss';
import { useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { modalStack } from './modalStack.ts';

interface ModalProps {
    title: string;
    // Called on Escape (only for the topmost modal). Clicking the backdrop does nothing, so edits are never lost by accident.
    onClose: () => void;
    // Buttons shown at the bottom, e.g. Save / Cancel.
    footer?: ReactNode;
    children: ReactNode;
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

let nextId = 1;

// Dialog above the page, rendered through a portal. Mount it only while needed.
const Modal = ({ title, onClose, footer, children }: ModalProps) => {
    const dialogRef = useRef<HTMLDivElement>(null);
    const idRef = useRef(nextId++);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    });

    useEffect(() => {
        const id = idRef.current;
        const opener = document.activeElement;
        modalStack.push(id);
        document.body.classList.add('modalOpen');
        dialogRef.current?.focus();

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && modalStack.isTop(id)) {
                event.preventDefault();
                onCloseRef.current();
            }
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            modalStack.remove(id);
            if (modalStack.size === 0) document.body.classList.remove('modalOpen');
            if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
        };
    }, []);

    // Keeps Tab inside the dialog.
    const trapFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
        if (event.key !== 'Tab' || !modalStack.isTop(idRef.current)) return;
        const dialog = dialogRef.current;
        if (!dialog) return;
        const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (items.length === 0) {
            event.preventDefault();
            return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || active === dialog)) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && active === last) {
            event.preventDefault();
            first.focus();
        }
    };

    return createPortal(
        <div className="modalBackdrop">
            <div
                ref={dialogRef}
                className="modal"
                role="dialog"
                aria-modal="true"
                aria-label={title}
                tabIndex={-1}
                onKeyDown={trapFocus}
            >
                <div className="modalHeader">{title}</div>
                <div className="modalBody">{children}</div>
                {footer && <div className="modalFooter">{footer}</div>}
            </div>
        </div>,
        document.body,
    );
};

export default Modal;
