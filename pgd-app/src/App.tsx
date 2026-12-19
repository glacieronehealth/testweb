import './App.css'
import { useEffect } from 'react';
import { rootStore } from './stores/RootStore.ts';

import Footer from './components/Footer.tsx'
import Header from './components/Header.tsx'
import Page from './components/Page.tsx'

function App() {
    useEffect(() => {
        void rootStore.contentStore.loadJson("/pgd.json");
        void rootStore.modeStore.loadJson("/app-mode.json");
    }, []);

    return  (
        <div className="app">
            <Header/>
            <main className="appMain">
                <Page/>
            </main>
            <Footer/>
        </div>
        );
}

export default App
