/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { observer } from 'mobx-react-lite';
import type { ContentStore } from '../stores/ContentStore.tsx';
import { ContentStoreProvider } from '../stores/StoreContext.ts';
import NodeRenderer from './NodeRenderer.tsx';

interface PageFrameRegionProps {
    store: ContentStore;
    className: string;
    as: 'header' | 'footer';
}

// Renders a header or footer document; nothing if that document is missing or not loaded.
const PageFrameRegion = observer(({ store, className, as: Tag }: PageFrameRegionProps) => {
    if (!store.root) {
        return null;
    }
    return (
        <ContentStoreProvider value={store}>
            <Tag className={className}>
                <NodeRenderer node={store.root} />
            </Tag>
        </ContentStoreProvider>
    );
});

export default PageFrameRegion;
