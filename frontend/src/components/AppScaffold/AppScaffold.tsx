/* eslint-disable operator-linebreak */
import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Breadcrumb from '../Breadcrumb/Breadcrumb';
import Sidebar from '../Sidebar/Sidebar';
import Toolbar from '../Toolbar/Toolbar';
import './AppScaffold.scss';
import setupFocusTimer from './setupFocusTimer';

function AppScaffold() {
  const mainContentRef = useRef<HTMLElement>(null);
  const location = useLocation();

  useEffect(() => setupFocusTimer(mainContentRef), [location.pathname]);

  return (
    <main className="app-scaffold-container" ref={mainContentRef} tabIndex={-1}>
      <Toolbar />
      <Breadcrumb />
      <div className="wrapper">
        <Sidebar />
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
