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
import type { PageReference } from '../interfaces/PageAdmin.ts';
import { describeReference } from '../pages/pageAdminLogic.ts';
import { isValidPageId } from '../pages/pageId.ts';
import Modal from './Modal.tsx';

interface PageActionDialogProps {
    kind: 'rename' | 'delete';
    pageId: string;
    onClose: () => void;
}

// Shows what refers to the page, then renames or deletes it once the user confirms.
const PageActionDialog = observer(({ kind, pageId, onClose }: PageActionDialogProps) => {
    const { pageAdminStore, siteStore, contentStore } = useStores();
    const [references, setReferences] = useState<PageReference[] | null>(null);
    const [newId, setNewId] = useState(pageId);

    useEffect(() => {
        let current = true;
        void pageAdminStore.references(pageId).then((found) => { if (current) setReferences(found); });
        return () => { current = false; };
    }, [pageAdminStore, pageId]);

    const isRename = kind === 'rename';
    const valid = !isRename || (isValidPageId(newId) && newId !== pageId && !pageAdminStore.exists(newId));
    const isCurrent = contentStore.pageId === pageId;

    const confirm = async () => {
        const done = isRename ? await pageAdminStore.rename(pageId, newId) : await pageAdminStore.delete(pageId);
        if (!done) return;
        // Reload so the page shows the rewritten references; the current page may have a new id or be gone.
        if (isRename) window.location.assign(siteStore.href(isCurrent ? newId : contentStore.pageId));
        else if (isCurrent) window.location.assign(siteStore.href(siteStore.config.home));
        else onClose();
    };

    return (
        <Modal
            title={isRename ? `Rename "${pageId}"` : `Delete "${pageId}"`}
            onClose={onClose}
            footer={
                <>
                    <button type="button" onClick={onClose} disabled={pageAdminStore.busy}>Cancel</button>
                    <button type="button" onClick={() => { void confirm(); }} disabled={!valid || references === null || pageAdminStore.busy}>
                        {isRename ? 'Rename' : 'Delete'}
                    </button>
                </>
            }
        >
            <div className="pageManager">
                {isRename && (
                    <label className="pageManagerField">
                        <span>New id (a different folder moves the page)</span>
                        <input
                            type="text"
                            aria-invalid={!valid}
                            value={newId}
                            onChange={(event) => { setNewId(event.target.value); }}
                        />
                    </label>
                )}
                {references === null && !pageAdminStore.error && <p>Checking references…</p>}
                {references?.length === 0 && <p>Nothing else refers to this page.</p>}
                {references && references.length > 0 && (
                    <>
                        <p>
                            {isRename
                                ? 'These references will be updated:'
                                : 'These references will be left pointing to a page that no longer exists:'}
                        </p>
                        <ul>
                            {[...new Set(references.map(describeReference))].map((text) => <li key={text}>{text}</li>)}
                        </ul>
                    </>
                )}
                {!isRename && <p>The page file is removed. Git can restore it.</p>}
                {pageAdminStore.error && <p className="pageManagerError" role="alert">{pageAdminStore.error}</p>}
            </div>
        </Modal>
    );
});

export default PageActionDialog;
