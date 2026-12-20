import "./Page.scss"
import { useStores } from '../stores/StoreContext.ts';
import { observer } from 'mobx-react-lite';
import NodeRenderer from './NodeRenderer.tsx';
import NotFound from './NotFound.tsx';

const Page = observer(() => {

    const { contentStore } = useStores();

    if (contentStore.loading) {
        return <div className="pageBody">Loading…</div>;
    }

    if (contentStore.notFound) {
        return <NotFound />;
    }

    if (contentStore.error) {
        return <div className="pageBody">{contentStore.error}</div>;
    }

    if (!contentStore.root) {
        return null;
    }

    return <NodeRenderer node={contentStore.root} />;

});

export default Page;
