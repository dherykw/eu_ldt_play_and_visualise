// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Anthony Leon
 *   Pablo Bruixola
 */
import { useMediaQuery } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Breadcrumb from '../Breadcrumb/Breadcrumb';
import Sidebar from '../Sidebar/Sidebar';
import Toolbar from '../Toolbar/Toolbar';
import './AppScaffold.scss';
import setupFocusTimer from './setupFocusTimer';

function AppScaffold() {
  const mainContentRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const isLargeScreen = useMediaQuery('(min-width: 1025px)');
  const [isSideBarOpen, setIsSideBarOpen] = useState(isLargeScreen);

  const outletKey = location.state?.resetTimestamp
    ? `${location.pathname}-${location.state.resetTimestamp}`
    : location.pathname;

  useEffect(() => setupFocusTimer(mainContentRef), [location.pathname]);

  useEffect(() => {
    setIsSideBarOpen(isLargeScreen);
  }, [isLargeScreen]);

  const toggleSidebar = () => {
    setIsSideBarOpen(!isSideBarOpen);
  };

  return (
    <main className="app-scaffold-container" ref={mainContentRef} tabIndex={-1}>
      <Toolbar />
      <Breadcrumb onToggleSidebar={toggleSidebar} isSideBarOpen={isSideBarOpen} />
      <div
        className="wrapper"
        style={{
          paddingLeft: isSideBarOpen ? '0' : '16px',
          paddingBottom: '49px',
        }}
      >
        {isSideBarOpen && <Sidebar />}
        <div className="app-container">
          <div className="app-content">
            <Outlet key={outletKey} />
          </div>
        </div>
      </div>
    </main>
  );
}

export default AppScaffold;
