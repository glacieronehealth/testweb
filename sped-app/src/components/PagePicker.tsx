/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { pickerOrder } from '../pages/pageAdminLogic.ts';

interface PagePickerProps {
    label: string;
    value: string;
    pages: string[];
    onChange: (pageId: string) => void;
    // Offered as the empty choice (value ""); without it a page must be chosen.
    emptyLabel?: string;
}

// Select among the existing pages, `site/` documents first. A current value that is no longer an existing page stays visible.
const PagePicker = ({ label, value, pages, onChange, emptyLabel }: PagePickerProps) => {
    const missing = value !== '' && !pages.includes(value);
    return (
        <label className="pageManagerField">
            <span>{label}</span>
            <select value={value} onChange={(event) => { onChange(event.target.value); }}>
                {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
                {missing && <option value={value}>{`${value} (does not exist)`}</option>}
                {pickerOrder(pages).map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
        </label>
    );
};

export default PagePicker;
