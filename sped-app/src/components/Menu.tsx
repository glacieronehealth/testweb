/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './Menu.scss';
import { lazy, useEffect, useId, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { parseMenuItems, visibleItems } from '../menu/menuItems.ts';
import type { MenuItem } from '../menu/menuItems.ts';
import { Menu as MenuIcon, X } from './icons.ts';
import NodeFrame from './NodeFrame.tsx';

// Loaded on demand: the editor is only needed in dev mode.
const MenuEditing = lazy(() => import('./MenuEditing.tsx'));

interface MenuListProps {
    items: MenuItem[];
    // Index path of this list's parent, joined by "."; "" for the top level.
    parentKey: string;
    openKey: string;
    onOpen: (key: string) => void;
    level: number;
}

const isOpen = (openKey: string, key: string) => openKey === key || openKey.startsWith(`${key}.`);

const MenuList = observer(({ items, parentKey, openKey, onOpen, level }: MenuListProps) => {
    const { siteStore, contentStore } = useStores();

    return (
        <ul className={`menuList menuList--level${String(Math.min(level, 2))}`}>
            {items.map((item, index) => {
                const key = parentKey === '' ? String(index) : `${parentKey}.${String(index)}`;
                const className = item.hidden ? 'menuItem menuItem--hidden' : 'menuItem';
                if (item.items) {
                    const open = isOpen(openKey, key);
                    return (
                        <li key={key} className={className}>
                            <button
                                type="button"
                                className="menuLink menuGroup"
                                aria-expanded={open}
                                onClick={() => { onOpen(open ? parentKey : key); }}
                            >
                                {item.label}
                            </button>
                            {open && (
                                <MenuList items={item.items} parentKey={key} openKey={openKey} onOpen={onOpen} level={level + 1} />
                            )}
                        </li>
                    );
                }
                const target = item.target ?? '';
                return (
                    <li key={key} className={className}>
                        <a
                            className="menuLink"
                            href={siteStore.href(target)}
                            aria-current={target === contentStore.pageId ? 'page' : undefined}
                        >
                            {item.label}
                        </a>
                    </li>
                );
            })}
        </ul>
    );
});

const Menu = observer(({ node }: NodeComponentProps) => {
    const { modeStore } = useStores();
    const [openKey, setOpenKey] = useState('');
    // Only used below 640px, where the top level collapses into a burger button.
    const [expanded, setExpanded] = useState(false);
    const listId = useId();
    const navRef = useRef<HTMLElement>(null);
    const items = visibleItems(parseMenuItems(node.props?.items), !modeStore.isProduction());

    const close = () => {
        setOpenKey('');
        setExpanded(false);
    };

    // Open groups and the burger menu close on a click elsewhere and on Escape.
    useEffect(() => {
        if (openKey === '' && !expanded) return;
        const onPointer = (event: PointerEvent) => {
            if (!navRef.current?.contains(event.target as Node)) close();
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close();
        };
        document.addEventListener('pointerdown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onPointer);
            document.removeEventListener('keydown', onKey);
        };
    }, [openKey, expanded]);

    return (
        <NodeFrame node={node} editor={<MenuEditing node={node} />}>
            {items.length > 0 ? (
                <nav ref={navRef} className={expanded ? 'menuNode menuNode--expanded' : 'menuNode'}>
                    <button
                        type="button"
                        className="menuBurger"
                        aria-label="Menu"
                        aria-expanded={expanded}
                        aria-controls={listId}
                        onClick={() => { if (expanded) close(); else setExpanded(true); }}
                    >
                        {expanded ? <X size={20} /> : <MenuIcon size={20} />}
                    </button>
                    <div id={listId} className="menuPanel">
                        <MenuList items={items} parentKey="" openKey={openKey} onOpen={setOpenKey} level={0} />
                    </div>
                </nav>
            ) : (
                !modeStore.isProduction() && <div className="menuNode menuNode--empty">Empty menu</div>
            )}
        </NodeFrame>
    );
});

export default Menu;
