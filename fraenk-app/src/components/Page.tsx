import "./Page.scss"
import { useStores } from '../stores/StoreContext.ts';
import { observer } from 'mobx-react-lite';
import { Fragment } from 'react';
import type { TreeNode } from '../interfaces/TreeNode.tsx';
import { componentFor } from './nodeRegistry.ts';

function renderNode(node: TreeNode) {
    const Component = componentFor(node.type);
    if (Component) {
        return <Component key={node.id} node={node} />;
    }
    // No dedicated component yet (section, list) — render the children directly.
    return <Fragment key={node.id}>{node.children?.map(renderNode)}</Fragment>;
}

const Page = observer(() => {

    const { contentStore } = useStores();

    if (contentStore.loading) {
        return <div className="pageBody">Loading…</div>;
    }

    if (contentStore.error) {
        return <div className="pageBody">{contentStore.error}</div>;
    }

    if (!contentStore.root) {
        return null;
    }

    return renderNode(contentStore.root);

});

export default Page;
