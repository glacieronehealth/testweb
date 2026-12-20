import './DevBar.scss';
import { lazy, Suspense, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { FileText } from './icons.ts';

// Loaded on demand: page management is only needed in dev mode.
const PageManager = lazy(() => import('./PageManager.tsx'));

// Site-level tools for the author; not part of the site, so it only exists in dev mode.
const DevBar = observer(() => {
    const { modeStore, contentStore } = useStores();
    const [managing, setManaging] = useState(false);

    if (modeStore.isProduction()) return null;

    return (
        <div className="devBar">
            <button type="button" className="devBarButton" onClick={() => { setManaging(true); }}>
                <FileText size={16} /> Pages
            </button>
            <span className="devBarPage">{contentStore.pageId}</span>
            {managing && (
                <Suspense fallback={null}>
                    <PageManager onClose={() => { setManaging(false); }} />
                </Suspense>
            )}
        </div>
    );
});

export default DevBar;
