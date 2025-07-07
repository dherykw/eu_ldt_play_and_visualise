/* eslint-disable operator-linebreak */
import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Breadcrumb from '../Breadcrumb/Breadcrumb';
import Sidebar from '../Sidebar/Sidebar';
import Toolbar from '../Toolbar/Toolbar';
import setupFocusTimer from './setupFocusTimer';
import './AppScaffold.scss';
import { APP_ROUTES } from '../../config/routes.const';
import Mapsbar from '../MapsBar/Mapsbar';

function AppScaffold() {
  const mainContentRef = useRef<HTMLElement>(null);
  const location = useLocation();

  useEffect(() => setupFocusTimer(mainContentRef), [location.pathname]);

  // eslint-disable-next-line operator-linebreak
  const isMapsSection =
    location.pathname === APP_ROUTES.MAPS_VISUALISATION ||
    location.pathname === APP_ROUTES.DATALAYERS ||
    location.pathname === APP_ROUTES.PLOTS;

  return (
    <main className="app-scaffold-container" ref={mainContentRef} tabIndex={-1}>
      <Toolbar />
      <Breadcrumb />
      <div className="wrapper">
        <Sidebar />
        {isMapsSection && <Mapsbar />}
        <div className="app-container">
          {/* Outlet key is important for focus */}
          <Outlet key={location.pathname} />
        </div>
      </div>
    </main>
  );
}

export default AppScaffold;
