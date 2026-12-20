import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';

// Built-in 404 document: works even if the site content is broken.
const NotFound = observer(() => {
    const { contentStore, siteStore } = useStores();
    const home = siteStore.config.home;

    return (
        <div className="pageBody">
            <h1>Page not found</h1>
            <p>The page you asked for does not exist.</p>
            {contentStore.pageId !== home && (
                <p><a href={siteStore.href(home)}>Back to the home page</a></p>
            )}
        </div>
    );
});

export default NotFound;
