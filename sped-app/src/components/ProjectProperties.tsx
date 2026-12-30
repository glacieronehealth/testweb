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
import Modal from './Modal.tsx';
import PagePicker from './PagePicker.tsx';
import type { Language } from '../interfaces/Language.ts';
import { builtinLanguageName, duplicateLanguageCodes, LANGUAGE_NAMES, normalizeLanguages } from '../pages/languageNames.ts';
import { newId } from '../utils/newId.ts';

interface ProjectPropertiesProps {
    onClose: () => void;
}

// The language codes with a built-in name, alphabetically, for the code suggestions.
const SUGGESTED_CODES = Object.keys(LANGUAGE_NAMES).sort();

// Site-wide settings from `sped.json`: title, default description, home page, default header
// and footer, the site's languages and its default language.
const ProjectProperties = observer(({ onClose }: ProjectPropertiesProps) => {
    const { siteStore, pageAdminStore } = useStores();
    const [config, setConfig] = useState(siteStore.config);
    // Rows of `languages` have no identity in the data model, so the form keeps one per row
    // (stable across code edits, unlike the index).
    const [rowKeys, setRowKeys] = useState<string[]>(() => siteStore.config.languages.map(() => newId()));

    useEffect(() => {
        if (!pageAdminStore.loaded) void pageAdminStore.load();
    }, [pageAdminStore]);

    const languages = config.languages;
    const hasEmptyCode = languages.some((language) => !language.code.trim());
    const duplicates = duplicateLanguageCodes(languages);
    const invalid = hasEmptyCode || duplicates.length > 0;
    const formError = hasEmptyCode
        ? 'Every language needs a code'
        : duplicates.length > 0
            ? `Language code ${duplicates.map((code) => `\`${code}\``).join(', ')} is used more than once`
            : null;

    const setLanguage = (index: number, patch: Partial<Language>) => {
        setConfig({ ...config, languages: languages.map((language, i) => (i === index ? { ...language, ...patch } : language)) });
    };

    const removeLanguage = (index: number) => {
        const next = languages.filter((_, i) => i !== index);
        const defaultStillConfigured = next.some((language) => language.code.trim() === config.defaultLanguage);
        setConfig({ ...config, languages: next, defaultLanguage: defaultStillConfigured ? config.defaultLanguage : '' });
        setRowKeys((keys) => keys.filter((_, i) => i !== index));
    };

    const addLanguage = () => {
        setConfig({ ...config, languages: [...languages, { code: '' }] });
        setRowKeys((keys) => [...keys, newId()]);
    };

    const displayOf = (language: Language): string => {
        const code = language.code.trim();
        const builtin = builtinLanguageName(code);
        if (builtin) return builtin;
        return (language.label ?? '').trim() || code;
    };

    const save = async () => {
        if (formError) return;
        // Reload, so that the page shows the new defaults and languages.
        if (await siteStore.save({ ...config, languages: normalizeLanguages(config.languages) })) window.location.reload();
    };

    return (
        <Modal
            title="Project properties"
            onClose={onClose}
            footer={
                <>
                    <button type="button" onClick={onClose} disabled={siteStore.saving}>Cancel</button>
                    <button type="button" onClick={() => { void save(); }} disabled={siteStore.saving || invalid}>Save</button>
                </>
            }
        >
            <div className="pageManager">
                <label className="pageManagerField">
                    <span>Site title (added to every page title)</span>
                    <input type="text" maxLength={200} value={config.title} onChange={(event) => { setConfig({ ...config, title: event.target.value }); }} />
                </label>
                <label className="pageManagerField">
                    <span>Default description (for pages without their own)</span>
                    <textarea rows={3} maxLength={500} value={config.description} onChange={(event) => { setConfig({ ...config, description: event.target.value }); }} />
                </label>
                <PagePicker label="Home page" value={config.home} pages={pageAdminStore.pages} onChange={(home) => { setConfig({ ...config, home }); }} />
                <PagePicker label="Default header" value={config.defaultHeader} pages={pageAdminStore.pages} onChange={(defaultHeader) => { setConfig({ ...config, defaultHeader }); }} />
                <PagePicker label="Default footer" value={config.defaultFooter} pages={pageAdminStore.pages} onChange={(defaultFooter) => { setConfig({ ...config, defaultFooter }); }} />

                <h2 className="pageManagerHeading">Languages</h2>
                {languages.map((language, index) => {
                    const builtin = builtinLanguageName(language.code);
                    return (
                        <div className="pageManagerLanguageRow" key={rowKeys[index]}>
                            <input
                                type="text"
                                list="language-codes"
                                value={language.code}
                                placeholder="Code (e.g. en)"
                                aria-label={`Language ${String(index + 1)}: code`}
                                onChange={(event) => { setLanguage(index, { code: event.target.value }); }}
                            />
                            {builtin !== undefined
                                ? <span className="pageManagerLanguageName">{builtin}</span>
                                : (
                                    <input
                                        type="text"
                                        value={language.label ?? ''}
                                        placeholder="Name (e.g. Chinese, Simplified)"
                                        aria-label={`Language ${String(index + 1)}: name`}
                                        onChange={(event) => { setLanguage(index, { label: event.target.value }); }}
                                    />
                                )}
                            <button type="button" aria-label={`Remove language ${String(index + 1)}`} onClick={() => { removeLanguage(index); }}>×</button>
                        </div>
                    );
                })}
                <button type="button" className="pageManagerAddLanguage" onClick={addLanguage}>Add language</button>
                <datalist id="language-codes">
                    {SUGGESTED_CODES.map((code) => <option key={code} value={code}>{LANGUAGE_NAMES[code]}</option>)}
                </datalist>
                {languages.length > 0 && (
                    <label className="pageManagerField">
                        <span>Default language</span>
                        <select value={config.defaultLanguage} onChange={(event) => { setConfig({ ...config, defaultLanguage: event.target.value }); }}>
                            {languages.map((language, index) => (
                                <option key={rowKeys[index]} value={language.code.trim()}>{displayOf(language)}</option>
                            ))}
                        </select>
                    </label>
                )}
                {formError && <p className="pageManagerError" role="alert">{formError}</p>}
                {siteStore.saveError && <p className="pageManagerError" role="alert">{siteStore.saveError}</p>}
            </div>
        </Modal>
    );
});

export default ProjectProperties;
