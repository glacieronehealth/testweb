import "./Page.scss"
import { useStores } from '../stores/RootStore';
import { observer } from 'mobx-react-lite';
import { Fragment } from 'react';
import type { TreeNode } from '../interfaces/TreeNode.tsx';
import Text from './Text.tsx';

function renderNode(node: TreeNode) {
    switch (node.type) {
        case "text":
            return <Text key={node.id} node={node} />;
        case "section":
        case "list":
            // No dedicated component yet — render the children directly.
            // Replace with <Section .../> / <List .../> once they exist.
            return <Fragment key={node.id}>{node.children?.map(renderNode)}</Fragment>;
        default:
            return null;
    }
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
