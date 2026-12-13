import { createContext, use } from 'react';
import { rootStore } from './RootStore.ts';
import type { RootStore } from './RootStore.ts';

const StoreContext = createContext<RootStore>(rootStore);

export const StoreProvider = StoreContext.Provider;
export const useStores = () => use(StoreContext);
