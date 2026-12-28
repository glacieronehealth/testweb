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
import { normalizeExternalLink, pageIdOfLink, pageLink } from '../links/linkLogic.ts';
import Modal from './Modal.tsx';
import PagePicker from './PagePicker.tsx';

interface LinkDialogProps {
    // Current link target at the selection, or null.
    href: string | null;
    onSave: (href: string) => void;
    onRemove: () => void;
    onClose: () => void;
}

// Sets, changes or removes the link at the editor's selection: a page of this site or an external address.
const LinkDialog = observer(({ href, onSave, onRemove, onClose }: LinkDialogProps) => {
    const { pageAdminStore, siteStore } = useStores();
    const currentPage = href === null ? null : pageIdOfLink(href);
    const [kind, setKind] = useState<'page' | 'external'>(href !== null && currentPage === null ? 'external' : 'page');
    const [pageId, setPageId] = useState(currentPage ?? siteStore.config.home);
    const [url, setUrl] = useState(href !== null && currentPage === null ? href : '');

    useEffect(() => {
        if (!pageAdminStore.loaded) void pageAdminStore.load();
    }, [pageAdminStore]);

    const external = normalizeExternalLink(url);
    const result = kind === 'page' ? (pageAdminStore.exists(pageId) ? pageLink(pageId) : null) : external;

    return (
        <Modal
            title="Link"
            onClose={onClose}
            footer={
                <>
                    {href !== null && <button type="button" onClick={onRemove}>Remove link</button>}
                    <button type="button" onClick={onClose}>Cancel</button>
                    <button type="button" disabled={result === null} onClick={() => { if (result !== null) onSave(result); }}>Set link</button>
                </>
            }
        >
            <div className="pageManager">
                <label className="pageManagerField">
                    <span>Link to</span>
                    <select value={kind} onChange={(event) => { setKind(event.target.value === 'external' ? 'external' : 'page'); }}>
                        <option value="page">A page of this site</option>
                        <option value="external">An external address</option>
                    </select>
                </label>
                {kind === 'page' ? (
                    <PagePicker label="Page" value={pageId} pages={pageAdminStore.pages} onChange={setPageId} />
                ) : (
                    <label className="pageManagerField">
                        <span>Address (https://…, http://… or mailto:…)</span>
                        <input
                            type="text"
                            aria-invalid={url !== '' && external === null}
                            value={url}
                            onChange={(event) => { setUrl(event.target.value); }}
                        />
                    </label>
                )}
            </div>
        </Modal>
    );
});

export default LinkDialog;
