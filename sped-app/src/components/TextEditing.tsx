/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { useEffect } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { TextStyle } from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import { useContentStore, useStores } from '../stores/StoreContext.ts';
import { TipTapAdapter } from '../adapters/TipTapAdapter.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { isAllowedLinkHref } from '../links/linkLogic.ts';
import { valueOf } from '../interfaces/TreeNode.ts';
import EditorMenu from './EditorMenu';
import './Text.scss';

const TextEditing = ({ node }: NodeComponentProps) => {

    const { formatStore } = useStores();
    const contentStore = useContentStore();

    const editor = useEditor({
        extensions: [StarterKit.configure({
            // Links are set deliberately through the link dialog; clicking one in the editor selects it for editing.
            link: {
                autolink: false,
                linkOnPaste: false,
                openOnClick: false,
                HTMLAttributes: {},
                isAllowedUri: (href) => isAllowedLinkHref(href),
            },
        }), TextAlign.configure({ types: ['heading', 'paragraph'] }), Subscript, Superscript, TextStyle, FontFamily],
        content: valueOf(node),
        onUpdate: ({ editor }) => {
            contentStore.updateNodeProps(node.id, { value: editor.getHTML() });
            formatStore.refresh();
        },
        onSelectionUpdate: () => {
            formatStore.refresh();
        },
    });

    // The menu talks to the editor only through the adapter contract,
    // so the TipTap binding stays out of the component layer.
    useEffect(() => {
        const adapter = new TipTapAdapter(editor);
        formatStore.register(adapter);
        return () => {
            formatStore.unregister(adapter);
        };
    }, [editor, formatStore]);

    return (
        <div className="textEditor">
            <EditorMenu />
            <EditorContent editor={editor} />
        </div>
    );
};

export default TextEditing;
