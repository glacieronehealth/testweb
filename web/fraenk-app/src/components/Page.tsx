import "./Page.scss"
import { useStores } from '../stores/RootStore';
import { observer } from 'mobx-react-lite';


const Page = observer(() => {

    const { contentStore } = useStores();
    const { modeStore } = useStores();

    if (contentStore.loading) {
        return <div className="pageBody">Loading…</div>;
    }

    if (contentStore.error) {
        return <div className="pageBody">{contentStore.error}</div>;
    }

    const node = contentStore.root;
    const style = modeStore.mode === "production" ? "pageBody" : "devPageBody";
    console.log("Using style: " + style);
    const props = node?.props || { value: "" };

    return <div className={style}>{String(props.value)}</div>;

});

export default Page;
