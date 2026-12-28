/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
// Single re-export point for all icons used in the project.
// Components import from here, never from the icon library directly,
// so the library can be swapped by changing this one file.
export {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    ArrowDown,
    ArrowUp,
    Bold,
    Code,
    FileText,
    Film,
    Image as ImageIcon,
    IndentDecrease,
    IndentIncrease,
    Italic,
    Link,
    List,
    Menu,
    ListOrdered,
    Pencil,
    Plus,
    Quote,
    Redo2,
    Save,
    Settings,
    SlidersHorizontal,
    Strikethrough,
    Subscript,
    Superscript,
    Trash2,
    Type,
    X,
    Undo2,
    Underline,
} from 'lucide-react';

// Size of the small icons on the node controls.
export const CONTROL_ICON_SIZE = 14;
