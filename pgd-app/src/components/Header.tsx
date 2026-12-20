import "./Header.scss"
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import PageFrameRegion from './PageFrameRegion.tsx';

const Header = observer(() => {
    const { headerStore } = useStores();
    return <PageFrameRegion store={headerStore} className="header" as="header" />;
});

export default Header;
