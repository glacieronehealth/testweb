import './App.css'
import { useEffect } from 'react';
import { rootStore } from './stores/RootStore.ts';

import DevBar from './components/DevBar.tsx'
import Footer from './components/Footer.tsx'
import Header from './components/Header.tsx'
import Page from './components/Page.tsx'
import PageMeta from './components/PageMeta.tsx'

function App() {
    useEffect(() => {
        void rootStore.start(window.location.search);
        void rootStore.modeStore.loadJson("app-mode.json");
    }, []);

    return  (
        <div className="app">
            <PageMeta/>
            <DevBar/>
            <Header/>
            <main className="appMain">
                <Page/>
            </main>
            <Footer/>
        </div>
        );
}

export default App
