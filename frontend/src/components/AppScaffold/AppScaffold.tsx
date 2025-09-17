/* eslint-disable operator-linebreak */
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
          paddingLeft: !isSideBarOpen ? '16px' : '0',
        }}
      >
        {isSideBarOpen && <Sidebar />}
        <div className="app-container">
          <div className="app-content">
            {/* Outlet key is important for focus */}
            <Outlet key={location.pathname} />
          </div>
        </div>
      </div>
    </main>
  );
}

export default AppScaffold;
