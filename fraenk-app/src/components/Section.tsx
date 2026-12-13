import './Section.scss';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import type { NodeComponentProps } from '../interfaces/NodeComponentProps.ts';
import AddNode from './AddNode.tsx';
import NodeFrame from './NodeFrame.tsx';
import NodeRenderer from './NodeRenderer.tsx';

const Section = observer(({ node }: NodeComponentProps) => {
    const { modeStore } = useStores();

    return (
        <NodeFrame node={node} container>
            <div className="sectionBody">
                {node.children?.map((child) => <NodeRenderer key={child.id} node={child} />)}
                {!modeStore.isProduction() && <AddNode parentId={node.id} />}
            </div>
        </NodeFrame>
    );
});

export default Section;
