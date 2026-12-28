/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { createContext, use } from 'react';
import { rootStore } from './RootStore.ts';
import type { RootStore } from './RootStore.ts';
import type { ContentStore } from './ContentStore.tsx';

const StoreContext = createContext<RootStore>(rootStore);

export const StoreProvider = StoreContext.Provider;
export const useStores = () => use(StoreContext);

// The document (page, header, footer) a component belongs to. Each document has its own
// ContentStore; node components get theirs from here instead of from RootStore, so the same
// components can render and edit any document. Without a provider this is the page.
const ContentStoreContext = createContext<ContentStore>(rootStore.contentStore);

export const ContentStoreProvider = ContentStoreContext.Provider;
export const useContentStore = () => use(ContentStoreContext);
