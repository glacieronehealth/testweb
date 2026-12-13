import { lazy } from 'react';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import { valueOf } from '../interfaces/TreeNode.tsx';
import NodeFrame from './NodeFrame.tsx';

// Loaded on demand: the editor is only needed in dev mode, never in production.
const TextEditing = lazy(() => import('./TextEditing.tsx'));

const Text = ({ node }: NodeComponentProps) => (
    <NodeFrame node={node} editor={<TextEditing node={node} />}>
        <div className="textValue" dangerouslySetInnerHTML={{ __html: valueOf(node) }} />
    </NodeFrame>
);

export default Text;
