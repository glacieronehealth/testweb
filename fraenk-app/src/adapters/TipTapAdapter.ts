import type { Editor } from '@tiptap/core';
// These imports bring the command-type augmentations (setTextAlign,
// setFontFamily, ...) into scope; the extensions are registered by
// the component that creates the editor.
import '@tiptap/extension-text-align';
import '@tiptap/extension-font-family';
import type {
    Alignment,
    EditorAdapter,
    FormatState,
    HeadingLevel,
} from '../interfaces/EditorAdapter.ts';

// Binds the editor-agnostic EditorAdapter contract to a concrete
// TipTap editor instance. All TipTap knowledge lives in this class.
export class TipTapAdapter implements EditorAdapter {
    private readonly editor: Editor;

    constructor(editor: Editor) {
        this.editor = editor;
    }

    getState(): FormatState {
        const parent = this.editor.state.selection.$from.parent;
        return {
            bold: this.editor.isActive('bold'),
            italic: this.editor.isActive('italic'),
            underline: this.editor.isActive('underline'),
            strike: this.editor.isActive('strike'),
            code: this.editor.isActive('code'),
            blockquote: this.editor.isActive('blockquote'),
            bulletList: this.editor.isActive('bulletList'),
            orderedList: this.editor.isActive('orderedList'),
            subscript: this.editor.isActive('subscript'),
            superscript: this.editor.isActive('superscript'),
            alignment: (parent.attrs.textAlign as Alignment | undefined) ?? 'left',
            heading: parent.type.name === 'heading'
                ? (parent.attrs.level as HeadingLevel)
                : 0,
            fontFamily: (this.editor.getAttributes('textStyle').fontFamily as string | undefined) ?? null,
        };
    }

    toggleBold() { this.editor.chain().focus().toggleBold().run(); }
    toggleItalic() { this.editor.chain().focus().toggleItalic().run(); }
    toggleUnderline() { this.editor.chain().focus().toggleUnderline().run(); }
    toggleStrike() { this.editor.chain().focus().toggleStrike().run(); }
    toggleCode() { this.editor.chain().focus().toggleCode().run(); }
    toggleBlockquote() { this.editor.chain().focus().toggleBlockquote().run(); }
    toggleBulletList() { this.editor.chain().focus().toggleBulletList().run(); }
    toggleOrderedList() { this.editor.chain().focus().toggleOrderedList().run(); }
    toggleSubscript() { this.editor.chain().focus().toggleSubscript().run(); }
    toggleSuperscript() { this.editor.chain().focus().toggleSuperscript().run(); }

    setAlignment(alignment: Alignment) {
        this.editor.chain().focus().setTextAlign(alignment).run();
    }

    setHeading(level: HeadingLevel) {
        const chain = this.editor.chain().focus();
        if (level === 0) {
            chain.setNode('paragraph');
        } else {
            chain.setNode('heading', { level });
        }
        chain.run();
    }

    setFontFamily(font: string) {
        const chain = this.editor.chain().focus();
        (font === '' ? chain.unsetFontFamily() : chain.setFontFamily(font)).run();
    }

    undo() { this.editor.chain().focus().undo().run(); }
    redo() { this.editor.chain().focus().redo().run(); }
}
