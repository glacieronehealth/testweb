/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import "./Footer.scss"
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import PageFrameRegion from './PageFrameRegion.tsx';

const Footer = observer(() => {
    const { footerStore } = useStores();
    return <PageFrameRegion store={footerStore} className="footer" as="footer" />;
});

export default Footer;
