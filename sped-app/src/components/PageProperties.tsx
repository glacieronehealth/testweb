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
import type { TranslationBundle } from '../interfaces/TranslationBundle.ts';
import { bundleFromRows } from '../pages/translationBundle.ts';
import { isValidBundleId } from '../pages/bundleId.ts';
import { LANGUAGE_NAMES, languageName } from '../pages/languageNames.ts';
import { newId } from '../utils/newId.ts';
import Modal from './Modal.tsx';
import PagePicker from './PagePicker.tsx';

interface PagePropertiesProps {
    onClose: () => void;
}

// One row of the translations editor: a language code and the page it translates to.
interface TranslationRow {
    code: string;
    target: string;
}

const toRows = (entries: TranslationBundle): TranslationRow[] => Object.entries(entries).map(([code, target]) => ({ code, target }));

// Settings of the current page, stored in its root node: its title and description, which header
// and footer it uses, and its translation set (the `translationBundle` pointer plus the rows of the set).
const PageProperties = observer(({ onClose }: PagePropertiesProps) => {
    const rootStore = useStores();
    const { contentStore, pageAdminStore, siteStore, i18nStore } = rootStore;
    const root = contentStore.root;
    const pageId = contentStore.pageId;
    const [headerId, setHeaderId] = useState(() => (root ? stringProp(root, 'headerId') : ''));
    const [footerId, setFooterId] = useState(() => (root ? stringProp(root, 'footerId') : ''));
    const [title, setTitle] = useState(() => (root ? stringProp(root, 'title') : ''));
    const [description, setDescription] = useState(() => (root ? stringProp(root, 'description') : ''));
    const [error, setError] = useState<string | null>(null);

    // The translations section: `armed` = the page should point at a set; `bundleId` is that set's id.
    // The rows and the seed (the bundle's state on the server when the modal opened) are local drafts.
    const initialPointer = root ? stringProp(root, 'translationBundle') : '';
    const [armed, setArmed] = useState(initialPointer !== '');
    const [bundleId, setBundleId] = useState(initialPointer);
    const [rows, setRows] = useState<TranslationRow[]>(() => (initialPointer ? toRows(i18nStore.entries) : []));
    const [seed] = useState<{ id: string; content: TranslationBundle }>(() => (initialPointer ? { id: initialPointer, content: i18nStore.entries } : { id: '', content: {} }));
    const [rowKeys, setRowKeys] = useState<string[]>(() => (initialPointer ? Object.keys(i18nStore.entries).map(() => newId()) : []));
    const [existingBundles, setExistingBundles] = useState<string[]>([]);

    useEffect(() => {
        if (!pageAdminStore.loaded) void pageAdminStore.load();
    }, [pageAdminStore]);

    useEffect(() => {
        void i18nStore.listBundles().then((ids) => { setExistingBundles(ids); });
    }, [i18nStore]);

    if (!root) return null;

    const setRowsFresh = (next: TranslationRow[]) => {
        setRows(next);
        setRowKeys(next.map(() => newId()));
    };

    const setRow = (index: number, patch: Partial<TranslationRow>) => {
        setRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
    };

    const addRow = () => {
        setRows([...rows, { code: '', target: pageId }]);
        setRowKeys((keys) => [...keys, newId()]);
    };

    const removeRow = (index: number) => {
        setRows(rows.filter((_, i) => i !== index));
        setRowKeys((keys) => keys.filter((_, i) => i !== index));
    };

    // "Add translation": arm the section with the suggested id; if a bundle with that id already
    // exists (e.g. an orphan), load its rows, otherwise prefill one row.
    const arm = async () => {
        const suggested = `${pageId}.i18n`;
        setArmed(true);
        setBundleId(suggested);
        if (existingBundles.includes(suggested)) {
            setRowsFresh(toRows(await i18nStore.loadBundle(suggested)));
        } else {
            setRowsFresh(siteStore.config.defaultLanguage
                ? [{ code: siteStore.config.defaultLanguage, target: pageId }]
                : [{ code: '', target: pageId }]);
        }
    };

    // Naming an existing bundle loads its rows into the editor; a new name keeps the current rows.
    const changeBundleId = async (value: string) => {
        setBundleId(value);
        const id = value.trim();
        if (id && existingBundles.includes(id)) {
            setRowsFresh(toRows(await i18nStore.loadBundle(id)));
        }
    };

    // Clears the pointer only; the bundle file stays (other pages may still use it).
    const removeSet = () => {
        setArmed(false);
        setRowsFresh([]);
    };

    const idValid = !armed || isValidBundleId(bundleId.trim());
    const rowsValid = rows.every((row) => row.code.trim() !== '');
    const invalid = armed && (!idValid || !rowsValid);
    const formError = !idValid
        ? 'The set id must be a page id plus ".i18n" (e.g. pages/about.i18n)'
        : !rowsValid
            ? 'Every row needs a language code'
            : null;

    const save = async () => {
        if (formError) return;
        const id = bundleId.trim();
        const content = bundleFromRows(rows);
        // Save the bundle only when it changed (id or rows).
        if (armed && (id !== seed.id || JSON.stringify(content) !== JSON.stringify(seed.content))) {
            if (!await i18nStore.saveBundle(id, content)) return; // the modal stays open; the pointer is not touched
        }
        // An empty choice removes the property, so the site default applies again.
        contentStore.updateNodeProps(root.id, {
            headerId: headerId || undefined,
            footerId: footerId || undefined,
            title: title.trim() || undefined,
            description: description.trim() || undefined,
            translationBundle: armed ? id : undefined,
        });
        if (await contentStore.save()) {
            await i18nStore.refresh();
            await rootStore.loadFrame();
            onClose();
        } else {
            setError(contentStore.saveError);
            contentStore.cancelChanges();
        }
    };

    const { defaultHeader, defaultFooter } = siteStore.config;

    const siteCodes = new Set(siteStore.config.languages.map((language) => language.code));
    const languageOptions = [
        ...siteStore.config.languages.map((language) => ({ code: language.code, name: languageName(language.code, siteStore.config.languages) })),
        ...Object.entries(LANGUAGE_NAMES).filter(([code]) => !siteCodes.has(code)).map(([code, name]) => ({ code, name })),
    ];

    return (
        <Modal
            title={`Properties of "${contentStore.pageId}"`}
            onClose={onClose}
            footer={
                <>
                    <button type="button" onClick={onClose} disabled={contentStore.saving || i18nStore.saving}>Cancel</button>
                    <button type="button" onClick={() => { void save(); }} disabled={contentStore.saving || i18nStore.saving || invalid}>Save</button>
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

                <h2 className="pageManagerHeading">Translations</h2>
                {!armed
                    ? <button type="button" onClick={() => { void arm(); }}>Add translation</button>
                    : (
                        <>
                            <label className="pageManagerField">
                                <span>Set id (the bundle file is &lt;id&gt;.json; e.g. pages/about.i18n)</span>
                                <input
                                    type="text"
                                    list="bundle-ids"
                                    value={bundleId}
                                    aria-invalid={!idValid}
                                    onChange={(event) => { void changeBundleId(event.target.value); }}
                                />
                            </label>
                            {rows.map((row, index) => (
                                <div className="pageManagerLanguageRow" key={rowKeys[index]}>
                                    <input
                                        type="text"
                                        list="translation-languages"
                                        value={row.code}
                                        placeholder="Language (e.g. en)"
                                        aria-label={`Translation ${String(index + 1)}: language`}
                                        onChange={(event) => { setRow(index, { code: event.target.value }); }}
                                    />
                                    <PagePicker label="Page" value={row.target} pages={pageAdminStore.pages} onChange={(target) => { setRow(index, { target }); }} />
                                    <button type="button" aria-label={`Remove translation ${String(index + 1)}`} onClick={() => { removeRow(index); }}>×</button>
                                </div>
                            ))}
                            <button type="button" onClick={addRow}>Add language</button>
                            <button type="button" onClick={removeSet}>Remove translations</button>
                            <datalist id="bundle-ids">
                                {existingBundles.map((id) => <option key={id} value={id}>{id}</option>)}
                            </datalist>
                            <datalist id="translation-languages">
                                {languageOptions.map((option) => <option key={option.code} value={option.code}>{option.name}</option>)}
                            </datalist>
                        </>
                    )}
                {formError && <p className="pageManagerError" role="alert">{formError}</p>}
                {i18nStore.saveError && <p className="pageManagerError" role="alert">{i18nStore.saveError}</p>}
                {error && <p className="pageManagerError" role="alert">{error}</p>}
            </div>
        </Modal>
    );
});

export default PageProperties;
