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
import { Box, useMediaQuery } from '@mui/material';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useActiveSession } from '../../context/ActiveSessionContext';
import { MapLayoutContext } from '../../context/MapLayoutContext';
import useAuth from '../../hooks/useAuth';
import Breadcrumb from '../Breadcrumb/Breadcrumb';
import CookiePreferencesButton from '../CookieBanner/CookiePreferencesButton';
import Sidebar from '../Sidebar/Sidebar';
import Toolbar from '../Toolbar/Toolbar';
import setupFocusTimer from './setupFocusTimer';

interface AppScaffoldProps {
  readonly onOpenCookiePreferences: () => void;
}

function AppScaffold({ onOpenCookiePreferences }: AppScaffoldProps) {
  const mainContentRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const isLargeScreen = useMediaQuery('(min-width: 1025px)');
  const [isSideBarOpen, setIsSideBarOpen] = useState(isLargeScreen);
  const [isMapLayout, setIsMapLayout] = useState(false);

  const { user } = useActiveSession();

  useAuth({ required: false });

  const handleSetIsMapLayout = useCallback((value: boolean) => {
    setIsMapLayout(value);
  }, []);

  const mapLayoutContextValue = useMemo(
    () => ({ setIsMapLayout: handleSetIsMapLayout }),
    [handleSetIsMapLayout],
  );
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
    <Box
      component="main"
      ref={mainContentRef}
      tabIndex={-1}
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        outline: 'none',
      }}
    >
      <Toolbar />
      <Breadcrumb onToggleSidebar={toggleSidebar} isSideBarOpen={isSideBarOpen} />
      <Box
        sx={{
          display: 'flex',
          flexGrow: 1,
          overflow: 'hidden',
          paddingLeft: isSideBarOpen ? '0' : '16px',
          paddingRight: '16px',
          paddingBottom: '49px',
        }}
      >
        {isSideBarOpen && <Sidebar />}
        <Box
          sx={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            width: '100%',
            flexGrow: 1,
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              padding: isMapLayout ? '0px' : '0px 24px 24px 24px',
              height: '100%',
              overflow: 'auto',
            }}
          >
            <Box
              sx={{
                maxWidth: isMapLayout ? 'none' : '1280px',
                margin: isMapLayout ? '0' : '0 auto',
              }}
            >
              <MapLayoutContext.Provider value={mapLayoutContextValue}>
                <Outlet key={outletKey} />
              </MapLayoutContext.Provider>
            </Box>
          </Box>
        </Box>
      </Box>
      {user && <CookiePreferencesButton onClick={onOpenCookiePreferences} />}
    </Box>
  );
}

export default AppScaffold;
