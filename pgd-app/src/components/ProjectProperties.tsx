import './PageManager.scss';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import Modal from './Modal.tsx';
import PagePicker from './PagePicker.tsx';

interface ProjectPropertiesProps {
    onClose: () => void;
}

// Site-wide settings from `pgd.json`: the home page and the default header and footer.
const ProjectProperties = observer(({ onClose }: ProjectPropertiesProps) => {
    const { siteStore, pageAdminStore } = useStores();
    const [config, setConfig] = useState(siteStore.config);

    useEffect(() => {
        if (!pageAdminStore.loaded) void pageAdminStore.load();
    }, [pageAdminStore]);

    const save = async () => {
        // Reload, so that the page shows the new defaults.
        if (await siteStore.save(config)) window.location.reload();
    };

    return (
        <Modal
            title="Project properties"
            onClose={onClose}
            footer={
                <>
                    <button type="button" onClick={onClose} disabled={siteStore.saving}>Cancel</button>
                    <button type="button" onClick={() => { void save(); }} disabled={siteStore.saving}>Save</button>
                </>
            }
        >
            <div className="pageManager">
                <PagePicker label="Home page" value={config.home} pages={pageAdminStore.pages} onChange={(home) => { setConfig({ ...config, home }); }} />
                <PagePicker label="Default header" value={config.defaultHeader} pages={pageAdminStore.pages} onChange={(defaultHeader) => { setConfig({ ...config, defaultHeader }); }} />
                <PagePicker label="Default footer" value={config.defaultFooter} pages={pageAdminStore.pages} onChange={(defaultFooter) => { setConfig({ ...config, defaultFooter }); }} />
                {siteStore.saveError && <p className="pageManagerError" role="alert">{siteStore.saveError}</p>}
            </div>
        </Modal>
    );
});

export default ProjectProperties;
