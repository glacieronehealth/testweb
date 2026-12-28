/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './PageManager.scss';
import { lazy, Suspense, useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { PROTECTED_PAGE_IDS, filterPages } from '../pages/pageAdminLogic.ts';
import { isValidPageId } from '../pages/pageId.ts';
import Modal from './Modal.tsx';
import { Pencil, Plus, Trash2 } from './icons.ts';

const PageActionDialog = lazy(() => import('./PageActionDialog.tsx'));
const LinkCheckDialog = lazy(() => import('./LinkCheckDialog.tsx'));

// Only this many matches are rendered; the search narrows down the rest.
const LIST_LIMIT = 200;

interface PageManagerProps {
    onClose: () => void;
}

// List of all pages with search, creating, renaming and deleting (dev mode only).
const PageManager = observer(({ onClose }: PageManagerProps) => {
    const { pageAdminStore, siteStore } = useStores();
    const [query, setQuery] = useState('');
    const [newId, setNewId] = useState('');
    const [checking, setChecking] = useState(false);
    const [action, setAction] = useState<{ kind: 'rename' | 'delete'; pageId: string } | null>(null);

    useEffect(() => {
        void pageAdminStore.load();
    }, [pageAdminStore]);

    const { pages, total } = filterPages(pageAdminStore.pages, query, LIST_LIMIT);
    const { home, defaultHeader, defaultFooter } = siteStore.config;
    const roles = (id: string) =>
        [id === home && 'home', id === defaultHeader && 'default header', id === defaultFooter && 'default footer'].filter(Boolean).join(', ');
    const isUsedBySite = (id: string) => PROTECTED_PAGE_IDS.includes(id) || id === home || id === defaultHeader || id === defaultFooter;
    const newIdValid = isValidPageId(newId) && !pageAdminStore.exists(newId);

    const create = async (event: SubmitEvent) => {
        event.preventDefault();
        if (newIdValid && (await pageAdminStore.create(newId))) {
            window.location.assign(siteStore.href(newId));
        }
    };

    return (
        <Modal title="Pages" onClose={onClose} footer={
            <>
                <button type="button" onClick={() => { setChecking(true); }}>Check links</button>
                <button type="button" onClick={onClose}>Close</button>
            </>
        }>
            <div className="pageManager">
                <form className="pageManagerBar" onSubmit={(event) => { void create(event); }}>
                    <input
                        type="text"
                        aria-label="New page id"
                        placeholder="New page id, e.g. news/2026/first"
                        aria-invalid={newId !== '' && !newIdValid}
                        value={newId}
                        onChange={(event) => { setNewId(event.target.value); }}
                    />
                    <button type="submit" disabled={!newIdValid || pageAdminStore.busy}>
                        <Plus size={14} /> Create
                    </button>
                </form>
                {newId !== '' && !newIdValid && (
                    <p className="pageManagerHint">
                        {pageAdminStore.exists(newId)
                            ? 'This page already exists.'
                            : 'Use lowercase letters, digits, "_" and "-" (starting with a letter or digit), "/" separates folders.'}
                    </p>
                )}
                <input
                    type="search"
                    aria-label="Search pages"
                    placeholder="Search pages"
                    value={query}
                    onChange={(event) => { setQuery(event.target.value); }}
                />
                {pageAdminStore.error && !action && <p className="pageManagerError" role="alert">{pageAdminStore.error}</p>}
                {pageAdminStore.loading && <p>Loading…</p>}
                <ul className="pageManagerList">
                    {pages.map((id) => (
                        <li key={id} className="pageManagerRow">
                            <a className="pageManagerId" href={siteStore.href(id)}>{id}</a>
                            {roles(id) && <span className="pageManagerRole">{roles(id)}</span>}
                            <span className="pageManagerActions">
                                <button
                                    type="button"
                                    aria-label={`Rename ${id}`}
                                    title={PROTECTED_PAGE_IDS.includes(id) ? 'Standard header/footer: cannot be renamed' : 'Rename or move'}
                                    disabled={PROTECTED_PAGE_IDS.includes(id)}
                                    onClick={() => { setAction({ kind: 'rename', pageId: id }); }}
                                >
                                    <Pencil size={14} />
                                </button>
                                <button
                                    type="button"
                                    aria-label={`Delete ${id}`}
                                    title={isUsedBySite(id) ? 'Used by the site config' : 'Delete'}
                                    disabled={isUsedBySite(id)}
                                    onClick={() => { setAction({ kind: 'delete', pageId: id }); }}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </span>
                        </li>
                    ))}
                </ul>
                {total > pages.length && <p className="pageManagerHint">{total - pages.length} more: refine the search.</p>}
                {!pageAdminStore.loading && total === 0 && <p className="pageManagerHint">No pages found.</p>}
            </div>
            {checking && (
                <Suspense fallback={null}>
                    <LinkCheckDialog onClose={() => { setChecking(false); }} />
                </Suspense>
            )}
            {action && (
                <Suspense fallback={null}>
                    <PageActionDialog kind={action.kind} pageId={action.pageId} onClose={() => { setAction(null); }} />
                </Suspense>
            )}
        </Modal>
    );
});

export default PageManager;
