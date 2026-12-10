import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useStores } from '../stores/RootStore';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { valueOf } from '../interfaces/TreeNode.tsx';

const TextEditing = ({ node }: NodeComponentProps) => {

    const { contentStore } = useStores();

    const editor = useEditor({
        extensions: [StarterKit],
        content: valueOf(node),
        onUpdate: ({ editor }) => {
            contentStore.updateNodeProps(node.id, { value: editor.getHTML() });
        },
    });

    return (
        <div className="textEditor">
            <EditorContent editor={editor} />
        </div>
    );
};

export default TextEditing;
