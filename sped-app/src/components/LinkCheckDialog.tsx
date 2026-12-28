/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import type { BrokenReference } from '../interfaces/PageAdmin.ts';
import { describeBrokenReference } from '../pages/pageAdminLogic.ts';
import Modal from './Modal.tsx';

interface LinkCheckDialogProps {
    onClose: () => void;
}

// Lists everything that points to a page which does not exist.
const LinkCheckDialog = observer(({ onClose }: LinkCheckDialogProps) => {
    const { pageAdminStore } = useStores();
    const [broken, setBroken] = useState<BrokenReference[] | null>(null);

    useEffect(() => {
        let current = true;
        void pageAdminStore.checkLinks().then((found) => { if (current) setBroken(found); });
        return () => { current = false; };
    }, [pageAdminStore]);

    return (
        <Modal title="Check links" onClose={onClose} footer={<button type="button" onClick={onClose}>Close</button>}>
            <div className="pageManager">
                {broken === null && !pageAdminStore.error && <p>Checking…</p>}
                {broken?.length === 0 && <p>All links to pages of this site work.</p>}
                {broken && broken.length > 0 && (
                    <ul>
                        {[...new Set(broken.map(describeBrokenReference))].map((text) => <li key={text}>{text}</li>)}
                    </ul>
                )}
                {pageAdminStore.error && <p className="pageManagerError" role="alert">{pageAdminStore.error}</p>}
            </div>
        </Modal>
    );
});

export default LinkCheckDialog;
