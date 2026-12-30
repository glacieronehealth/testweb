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
import LangSelect from './LangSelect.tsx';
import Panel from './Panel.tsx';
import Text from './Text.tsx';
import Video from './Video.tsx';
import type { StyleOption } from '../style/nodeStyle.ts';

const CONTENT_STYLE: readonly StyleOption[] = ['bg', 'color', 'padding', 'margin'];
const CONTAINER_STYLE: readonly StyleOption[] = [...CONTENT_STYLE, 'valign'];

// The single place where node types are connected to their components.
// Adding a node type = implement the component + one line here + extend NODE_TYPES.
registerNodeType('text', { component: Text, label: 'Text', styleOptions: CONTENT_STYLE });
registerNodeType('image', { component: Image, label: 'Image', styleOptions: CONTENT_STYLE });
registerNodeType('document', { component: Document, label: 'Document', styleOptions: CONTENT_STYLE });
registerNodeType('video', { component: Video, label: 'Video', styleOptions: CONTENT_STYLE });
registerNodeType('menu', { component: Menu, label: 'Menu', styleOptions: CONTENT_STYLE });
registerNodeType('langselect', { component: LangSelect, label: 'Language selector', styleOptions: CONTENT_STYLE });
registerNodeType('section', { component: Container, label: 'Section', styleOptions: CONTAINER_STYLE });
registerNodeType('panel', { component: Panel, label: 'Panel', styleOptions: CONTENT_STYLE });
registerNodeType('cell', { component: Container, label: 'Cell', styleOptions: CONTAINER_STYLE });
