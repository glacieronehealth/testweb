/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { pageMeta } from '../pages/pageMeta.ts';

// Keeps the tab title and the meta description in step with the shown page. Renders nothing.
// A missing page keeps the site's own title and description.
const PageMeta = observer(() => {
    const { contentStore, siteStore } = useStores();
    const { title, description } = pageMeta(contentStore.notFound ? null : contentStore.root, siteStore.config);

    useEffect(() => {
        document.title = title;
    }, [title]);

    useEffect(() => {
        let tag = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
        if (description === '') {
            tag?.remove();
            return;
        }
        if (!tag) {
            tag = document.createElement('meta');
            tag.name = 'description';
            document.head.append(tag);
        }
        tag.content = description;
    }, [description]);

    return null;
});

export default PageMeta;
