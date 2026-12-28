/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import type { ComponentType } from 'react';
import { NODE_TYPES } from '../interfaces/TreeNode.ts';
import type { NodeType } from '../interfaces/TreeNode.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import type { StyleOption } from '../style/nodeStyle.ts';

// Maps node types to their components. Components register themselves in
// registerNodeTypes.ts, so this module does not depend on any concrete component
// (which lets containers render their children without a circular import).

interface NodeTypeInfo {
    component: ComponentType<NodeComponentProps>;
    // Shown to the user when choosing which component to add.
    label: string;
    // The style options offered in the editor (see style/nodeStyle.ts); none if omitted.
    styleOptions?: readonly StyleOption[];
}

const registry = new Map<NodeType, NodeTypeInfo>();

export function registerNodeType(type: NodeType, info: NodeTypeInfo): void {
    registry.set(type, info);
}

export function styleOptionsFor(type: NodeType): readonly StyleOption[] {
    return registry.get(type)?.styleOptions ?? [];
}

// Undefined for types without a dedicated component yet.
export function componentFor(type: NodeType): ComponentType<NodeComponentProps> | undefined {
    return registry.get(type)?.component;
}

// The types a user can add, in the order of NODE_TYPES.
export function addableTypes(): { type: NodeType; label: string }[] {
    return NODE_TYPES.flatMap((type) => {
        const info = registry.get(type);
        return info ? [{ type, label: info.label }] : [];
    });
}
