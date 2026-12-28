/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './DevBar.scss';
import { lazy, Suspense, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { FileText, Settings, SlidersHorizontal } from './icons.ts';

// Loaded on demand: page management is only needed in dev mode.
const PageManager = lazy(() => import('./PageManager.tsx'));
const PageProperties = lazy(() => import('./PageProperties.tsx'));
const ProjectProperties = lazy(() => import('./ProjectProperties.tsx'));

type Tool = 'pages' | 'page' | 'project';

// Site-level tools for the author; not part of the site, so it only exists in dev mode.
const DevBar = observer(() => {
    const { modeStore, contentStore } = useStores();
    const [tool, setTool] = useState<Tool | null>(null);

    if (modeStore.isProduction()) return null;

    const close = () => { setTool(null); };

    return (
        <div className="devBar">
            <button type="button" className="devBarButton" onClick={() => { setTool('pages'); }}>
                <FileText size={16} /> Pages
            </button>
            <button type="button" className="devBarButton" disabled={!contentStore.root} onClick={() => { setTool('page'); }}>
                <SlidersHorizontal size={16} /> Page properties
            </button>
            <button type="button" className="devBarButton" onClick={() => { setTool('project'); }}>
                <Settings size={16} /> Project properties
            </button>
            <span className="devBarPage">{contentStore.pageId}</span>
            {tool && (
                <Suspense fallback={null}>
                    {tool === 'pages' && <PageManager onClose={close} />}
                    {tool === 'page' && <PageProperties onClose={close} />}
                    {tool === 'project' && <ProjectProperties onClose={close} />}
                </Suspense>
            )}
        </div>
    );
});

export default DevBar;
