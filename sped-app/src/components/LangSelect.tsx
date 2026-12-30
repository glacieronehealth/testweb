/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './LangSelect.scss';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import { languageName } from '../pages/languageNames.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import NodeFrame from './NodeFrame.tsx';

// The site's language selector: one option per entry of this page's translation set.
// Switching is a full page load (query routing). The set is used only if it has at least
// two entries and names the current page; otherwise it is treated as missing.
const LangSelect = observer(({ node }: NodeComponentProps) => {
    const { modeStore, siteStore, contentStore, i18nStore } = useStores();
    const entries = Object.entries(i18nStore.entries);
    const usable = entries.length >= 2 && entries.some(([, pageId]) => pageId === contentStore.pageId);
    const options = usable ? entries : [];

    return (
        <NodeFrame node={node}>
            {options.length > 0 ? (
                <select
                    className="langSelect"
                    aria-label="Language"
                    value={contentStore.pageId}
                    onChange={(event) => {
                        if (event.target.value !== contentStore.pageId) {
                            window.location.href = siteStore.href(event.target.value);
                        }
                    }}
                >
                    {options.map(([code, pageId]) => (
                        <option key={code} value={pageId}>
                            {languageName(code, siteStore.config.languages)}
                        </option>
                    ))}
                </select>
            ) : (
                !modeStore.isProduction() && <div className="langSelect langSelect--empty">No translation set</div>
            )}
        </NodeFrame>
    );
});

export default LangSelect;
