import "./Footer.scss"
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import PageFrameRegion from './PageFrameRegion.tsx';

const Footer = observer(() => {
    const { footerStore } = useStores();
    return <PageFrameRegion store={footerStore} className="footer" as="footer" />;
});

export default Footer;
