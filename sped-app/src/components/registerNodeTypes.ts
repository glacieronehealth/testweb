/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { registerNodeType } from './nodeRegistry.ts';
import Container from './Container.tsx';
import Document from './Document.tsx';
import Image from './Image.tsx';
import Menu from './Menu.tsx';
import Panel from './Panel.tsx';
import Text from './Text.tsx';

// The single place where node types are connected to their components.
// Adding a node type = implement the component + one line here + extend NODE_TYPES.
registerNodeType('text', { component: Text, label: 'Text' });
registerNodeType('image', { component: Image, label: 'Image' });
registerNodeType('document', { component: Document, label: 'Document' });
registerNodeType('menu', { component: Menu, label: 'Menu' });
registerNodeType('section', { component: Container, label: 'Section' });
registerNodeType('panel', { component: Panel, label: 'Panel' });
registerNodeType('cell', { component: Container, label: 'Cell' });
