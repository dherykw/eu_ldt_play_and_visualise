// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { Box, CircularProgress, CssBaseline, ThemeProvider } from '@mui/material';
import { useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AppScaffold from './components/AppScaffold/AppScaffold';
import CookieBanner from './components/CookieBanner/CookieBanner';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
import SessionExpiredDialog from './components/SessionExpiredDialog';
import { APP_ROUTES } from './config/routes.const';
import { useActiveSession } from './context/ActiveSessionContext';
import { ApiServiceContext } from './context/ApiServiceContext';
import { AppConfigProvider, useAppConfigContext } from './context/AppConfigContext';
import { MunicipalContextProvider, useMunicipalContext } from './context/MunicipalContext';
import { canNavigate, DeploymentExtensions, ExtensionRoute, useDeploymentExtensions } from './extensions/DeploymentExtensions';
import { legacyEmbedRoute, legacyRoutes } from './extensions/legacyRoutes';
import ErrorPage from './pages/ErrorPage/ErrorPage';
import FetchApiService from './services/api/FetchApiService';
import theme from './theme/theme';

function HomeRoute() {
  const { user } = useActiveSession();
  const { modules, configured } = useDeploymentExtensions();
  const { search } = useLocation();
  const accessible = modules.flatMap(({ routes }) => routes).filter((route) => canNavigate(route, user));
  const destination = configured
    ? (accessible.find((route) => route.navigation?.home) ?? accessible[0])?.path
    : APP_ROUTES.MAPS_VISUALISATION;
  if (!destination) return <p role="status">No hay secciones disponibles.</p>;
  return <Navigate to={{ pathname: destination, search }} replace />;
}

function AppContent() {
  const { selected } = useMunicipalContext();
  const { expiredActiveSession } = useActiveSession();
  const { modules, configured, loading: extensionsLoading } = useDeploymentExtensions();
  const { config, loading, error } = useAppConfigContext();
  const [showCookiePreferences, setShowCookiePreferences] = useState(false);

  const apiService = useMemo(() => {
    if (config) {
      return new FetchApiService(config.apiBaseUrl, selected);
    }
    return null;
  }, [config, selected]);

  if (loading || extensionsLoading) {
    return (
      <Box
        sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: 'red' }}>
        <h1>Configuration Error</h1>
        <p>{`Failed to load application configuration: ${error.message}`}</p>
        <p>Please ensure the setup.json file is accessible and correctly formatted.</p>
      </div>
    );
  }

  if (!config || !apiService) {
    return <div>Initializing application...</div>;
  }

  const contributedRoutes = (layout: 'shell' | 'embedded') =>
    modules.flatMap((artifact) => artifact.routes.filter((route) => (route.layout ?? 'shell') === layout)
      .map((route) => (
        <Route key={route.path} path={route.path} element={<ExtensionRoute artifact={artifact} route={route} />} />
      )));

  return (
    <ApiServiceContext.Provider value={apiService}>
      <ErrorBoundary>
        <Routes key={selected ?? 'unscoped'}>
          <Route
            element={<AppScaffold onOpenCookiePreferences={() => setShowCookiePreferences(true)} />}
          >
            <Route path="/" element={<HomeRoute />} />
            {!configured && legacyRoutes()}
            {contributedRoutes('shell')}
            <Route path="*" element={<Navigate to="/not-found" replace />} />
          </Route>

          <Route path="/400" element={<ErrorPage code={400} apiBaseUrl={config.apiBaseUrl} />} />
          <Route path="/401" element={<ErrorPage code={401} apiBaseUrl={config.apiBaseUrl} />} />
          <Route path="/403" element={<ErrorPage code={403} apiBaseUrl={config.apiBaseUrl} />} />
          <Route path="/500" element={<ErrorPage code={500} apiBaseUrl={config.apiBaseUrl} />} />
          <Route path="/503" element={<ErrorPage code={503} apiBaseUrl={config.apiBaseUrl} />} />
          <Route
            path="/not-found"
            element={<ErrorPage code={404} apiBaseUrl={config.apiBaseUrl} />}
          />
          <Route
            path="/internal-server-error"
            element={<ErrorPage code={500} apiBaseUrl={config.apiBaseUrl} />}
          />
          {!configured && legacyEmbedRoute()}
          {contributedRoutes('embedded')}
        </Routes>
      </ErrorBoundary>
      <SessionExpiredDialog open={expiredActiveSession} />
      <CookieBanner
        apiService={apiService}
        open={showCookiePreferences}
        onManualClose={() => setShowCookiePreferences(false)}
      />
    </ApiServiceContext.Provider>
  );
}

function App() {
  return (
    <AppConfigProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <MunicipalContextProvider>
          <DeploymentExtensions><AppContent /></DeploymentExtensions>
        </MunicipalContextProvider>
      </ThemeProvider>
    </AppConfigProvider>
  );
}

export default App;
