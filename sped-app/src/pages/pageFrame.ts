/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { SiteConfig } from '../interfaces/SiteConfig.ts';
import type { TreeNode } from '../interfaces/TreeNode.ts';
import { isValidPageId } from './pageId.ts';

export interface FrameIds {
    header: string;
    footer: string;
}

// The header and footer documents of a page: its root props `headerId` / `footerId` if they hold
// valid page ids, otherwise the site defaults.
export function frameIds(root: TreeNode | null, config: SiteConfig): FrameIds {
    const own = (key: string) => {
        const value = root?.props?.[key];
        return isValidPageId(value) ? value : null;
    };
    return {
        header: own('headerId') ?? config.defaultHeader,
        footer: own('footerId') ?? config.defaultFooter,
    };
}
