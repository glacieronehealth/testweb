import { lazy } from 'react';
import { observer } from 'mobx-react-lite';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { valueOf } from '../interfaces/TreeNode.tsx';
import NodeFrame from './NodeFrame.tsx';

// Loaded on demand: the editor is only needed in dev mode, never in production.
const TextEditing = lazy(() => import('./TextEditing.tsx'));

// observer: re-renders when the node's props change (e.g. after saving or cancelling an edit).
const Text = observer(({ node }: NodeComponentProps) => (
    <NodeFrame node={node} editor={<TextEditing node={node} />}>
        {/* Content is author-written and trusted (see AGENTS.md); sanitize if that ever changes. */}
        {/* eslint-disable-next-line react-dom/no-dangerously-set-innerhtml */}
        <div className="textValue" dangerouslySetInnerHTML={{ __html: valueOf(node) }} />
    </NodeFrame>
));

export default Text;
