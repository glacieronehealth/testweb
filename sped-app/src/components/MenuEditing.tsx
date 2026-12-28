/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './MenuEditing.scss';
import type { ChangeEvent } from 'react';
import { useEffect, useId } from 'react';
import { observer } from 'mobx-react-lite';
import { useContentStore, useStores } from '../stores/StoreContext.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { addItem, countItems, moveItem, parseMenuItems, removeItem, setGroup, updateItem } from '../menu/menuItems.ts';
import type { MenuItem, MenuPath } from '../menu/menuItems.ts';
import { isValidPageId } from '../pages/pageId.ts';
import { ArrowDown, ArrowUp, Plus, Trash2 } from './icons.ts';

// The raw stored items, so unfinished entries (empty target) stay editable.
function rawItems(value: unknown): MenuItem[] {
    return Array.isArray(value) ? (value as MenuItem[]) : [];
}

// Edits the menu items as a tree. Changes are saved or cancelled with the edit.
const MenuEditing = observer(({ node }: NodeComponentProps) => {
    const contentStore = useContentStore();
    const { pageAdminStore } = useStores();
    const listId = useId();

    useEffect(() => {
        if (!pageAdminStore.loaded) void pageAdminStore.load();
    }, [pageAdminStore]);
    const items = rawItems(node.props?.items);
    const unusable = countItems(items) - countItems(parseMenuItems(items));

    const missing = (target: string) => pageAdminStore.loaded && isValidPageId(target) && !pageAdminStore.exists(target);

    const apply = (next: MenuItem[]) => { contentStore.updateNodeProps(node.id, { items: next }); };

    const renderList = (list: MenuItem[], parent: MenuPath) => (
        <ul className="menuEditingList">
            {list.map((item, index) => {
                const path = [...parent, index];
                const isGroup = item.items !== undefined;
                const change = (patch: Partial<MenuItem>) => { apply(updateItem(items, path, patch)); };
                const target = item.target ?? '';
                return (
                    <li key={path.join('.')} className="menuEditingItem">
                        <div className="menuEditingRow">
                            <input
                                type="text"
                                aria-label="Label"
                                placeholder="Label"
                                value={item.label}
                                onChange={(event: ChangeEvent<HTMLInputElement>) => { change({ label: event.target.value }); }}
                            />
                            {isGroup ? (
                                <span className="menuEditingKind">Group</span>
                            ) : (
                                <input
                                    type="text"
                                    aria-label="Target page id"
                                    placeholder="page id, e.g. main"
                                    list={listId}
                                    aria-invalid={!isValidPageId(target)}
                                    title={missing(target) ? 'No page with this id exists (yet)' : undefined}
                                    className={missing(target) ? 'menuEditingMissing' : undefined}
                                    value={target}
                                    onChange={(event: ChangeEvent<HTMLInputElement>) => { change({ target: event.target.value }); }}
                                />
                            )}
                        </div>
                        <div className="menuEditingRow menuEditingActions">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={item.hidden === true}
                                    onChange={(event) => { change({ hidden: event.target.checked ? true : undefined }); }}
                                />
                                Hidden
                            </label>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={isGroup}
                                    onChange={(event) => { apply(setGroup(items, path, event.target.checked)); }}
                                />
                                Group
                            </label>
                            <button type="button" aria-label="Move up" onClick={() => { apply(moveItem(items, path, -1)); }}>
                                <ArrowUp size={14} />
                            </button>
                            <button type="button" aria-label="Move down" onClick={() => { apply(moveItem(items, path, 1)); }}>
                                <ArrowDown size={14} />
                            </button>
                            <button type="button" aria-label="Delete item" onClick={() => { apply(removeItem(items, path)); }}>
                                <Trash2 size={14} />
                            </button>
                        </div>
                        {item.items && renderList(item.items, path)}
                        {item.items && (
                            <button type="button" className="menuEditingAdd" onClick={() => { apply(addItem(items, path)); }}>
                                <Plus size={14} /> Add sub-item
                            </button>
                        )}
                    </li>
                );
            })}
        </ul>
    );

    return (
        <div className="menuEditing">
            <datalist id={listId}>
                {pageAdminStore.pages.map((id) => <option key={id} value={id} />)}
            </datalist>
            {renderList(items, [])}
            <button type="button" className="menuEditingAdd" onClick={() => { apply(addItem(items, [])); }}>
                <Plus size={14} /> Add item
            </button>
            {unusable > 0 && <p className="menuEditingHint">Items without a label or a valid page id are not shown.</p>}
        </div>
    );
});

export default MenuEditing;
