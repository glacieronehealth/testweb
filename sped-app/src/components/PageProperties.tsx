/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './PageManager.scss';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { stringProp } from '../interfaces/TreeNode.ts';
import Modal from './Modal.tsx';
import PagePicker from './PagePicker.tsx';

interface PagePropertiesProps {
    onClose: () => void;
}

// Settings of the current page, stored in its root node: its title and description, and which header and footer it uses.
const PageProperties = observer(({ onClose }: PagePropertiesProps) => {
    const rootStore = useStores();
    const { contentStore, pageAdminStore, siteStore } = rootStore;
    const root = contentStore.root;
    const [headerId, setHeaderId] = useState(() => (root ? stringProp(root, 'headerId') : ''));
    const [footerId, setFooterId] = useState(() => (root ? stringProp(root, 'footerId') : ''));
    const [title, setTitle] = useState(() => (root ? stringProp(root, 'title') : ''));
    const [description, setDescription] = useState(() => (root ? stringProp(root, 'description') : ''));
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!pageAdminStore.loaded) void pageAdminStore.load();
    }, [pageAdminStore]);

    if (!root) return null;

    const save = async () => {
        // An empty choice removes the property, so the site default applies again.
        contentStore.updateNodeProps(root.id, {
            headerId: headerId || undefined,
            footerId: footerId || undefined,
            title: title.trim() || undefined,
            description: description.trim() || undefined,
        });
        if (await contentStore.save()) {
            await rootStore.loadFrame();
            onClose();
        } else {
            setError(contentStore.saveError);
            contentStore.cancelChanges();
        }
    };

    const { defaultHeader, defaultFooter } = siteStore.config;

    return (
        <Modal
            title={`Properties of "${contentStore.pageId}"`}
            onClose={onClose}
            footer={
                <>
                    <button type="button" onClick={onClose} disabled={contentStore.saving}>Cancel</button>
                    <button type="button" onClick={() => { void save(); }} disabled={contentStore.saving}>Save</button>
                </>
            }
        >
            <div className="pageManager">
                <label className="pageManagerField">
                    <span>Title (browser tab and search results)</span>
                    <input type="text" maxLength={200} placeholder={siteStore.config.title} value={title} onChange={(event) => { setTitle(event.target.value); }} />
                </label>
                <label className="pageManagerField">
                    <span>Description (search results)</span>
                    <textarea rows={3} maxLength={500} placeholder={siteStore.config.description} value={description} onChange={(event) => { setDescription(event.target.value); }} />
                </label>
                <PagePicker label="Header" value={headerId} pages={pageAdminStore.pages} onChange={setHeaderId} emptyLabel={`Site default (${defaultHeader})`} />
                <PagePicker label="Footer" value={footerId} pages={pageAdminStore.pages} onChange={setFooterId} emptyLabel={`Site default (${defaultFooter})`} />
                {error && <p className="pageManagerError" role="alert">{error}</p>}
            </div>
        </Modal>
    );
});

export default PageProperties;
