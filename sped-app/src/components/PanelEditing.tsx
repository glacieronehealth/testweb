/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './PanelEditing.scss';
import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { observer } from 'mobx-react-lite';
import { useContentStore } from '../stores/StoreContext.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import {
    MAX_COLUMNS, MAX_RATIO, MAX_ROWS, MIN_COLUMNS, MIN_ROWS, isValidRows, panelColumns, panelRows, parseColumns,
} from '../tree/panelLayout.ts';
import PanelGrid from './PanelGrid.tsx';

const COLUMN_PRESETS: number[][] = [
    [1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [1, 5], [5, 1], [1, 1, 1], [1, 2, 1], [1, 4, 1], [1, 1, 1, 1],
];

const ROW_OPTIONS = Array.from({ length: MAX_ROWS - MIN_ROWS + 1 }, (_, index) => MIN_ROWS + index);

const formatColumns = (columns: number[]) => columns.join(':');

// Settings of a panel (column ratios and number of rows) above a live preview of the grid.
// Changes are applied immediately and saved or cancelled together with the edit.
const PanelEditing = observer(({ node }: NodeComponentProps) => {
    const contentStore = useContentStore();
    const columns = panelColumns(node);
    const rows = panelRows(node);
    const [customText, setCustomText] = useState(() => formatColumns(columns));
    const customIsValid = parseColumns(customText) !== null;

    const choosePreset = (preset: number[]) => {
        setCustomText(formatColumns(preset));
        contentStore.updatePanelLayout(node.id, preset, rows);
    };

    const changeCustom = (event: ChangeEvent<HTMLInputElement>) => {
        const text = event.target.value;
        setCustomText(text);
        const parsed = parseColumns(text);
        if (parsed) contentStore.updatePanelLayout(node.id, parsed, rows);
    };

    const changeRows = (event: ChangeEvent<HTMLSelectElement>) => {
        const next = Number(event.target.value);
        if (isValidRows(next)) contentStore.updatePanelLayout(node.id, columns, next);
    };

    return (
        <div className="panelEditing">
            <div className="panelSettings">
                <div className="panelSetting">
                    <span>Column ratio</span>
                    <div className="panelPresets">
                        {COLUMN_PRESETS.map((preset) => (
                            <button
                                key={formatColumns(preset)}
                                type="button"
                                className="panelPreset"
                                aria-pressed={formatColumns(preset) === formatColumns(columns)}
                                onClick={() => { choosePreset(preset); }}
                            >
                                {formatColumns(preset)}
                            </button>
                        ))}
                    </div>
                </div>
                <label className="panelSetting">
                    <span>Custom ratio</span>
                    <input type="text" value={customText} placeholder="1:4:1" aria-invalid={!customIsValid} onChange={changeCustom} />
                    {!customIsValid && (
                        <span className="saveError" role="alert">
                            Enter {MIN_COLUMNS} to {MAX_COLUMNS} whole numbers from 1 to {MAX_RATIO}, e.g. 1:4:1
                        </span>
                    )}
                </label>
                <label className="panelSetting">
                    <span>Rows</span>
                    <select value={rows} onChange={changeRows}>
                        {ROW_OPTIONS.map((count) => <option key={count} value={count}>{count}</option>)}
                    </select>
                </label>
            </div>
            <PanelGrid node={node} />
        </div>
    );
});

export default PanelEditing;
