import './App.css'
import { observer } from 'mobx-react-lite';
import { rootStore } from './stores/RootStore.tsx';

import Footer from './components/Footer.tsx'
import Header from './components/Header.tsx'
import Page from './components/Page.tsx'

function App() {
    const contentStore = rootStore.contentStore;
    const modeStore = rootStore.modeStore;

    contentStore.loadJson("/fraenk.json");
    modeStore.loadJson("/app-mode.json");

    return  (
        <div>
            <Header/>
            <Page/>
            <Footer/>
        </div>
        );
}

export default observer(App)
