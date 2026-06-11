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
import { Navigate, Route, Routes } from 'react-router-dom';
import AppScaffold from './components/AppScaffold/AppScaffold';
import CookieBanner from './components/CookieBanner/CookieBanner';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
import { BatchExecutionsProvider } from './components/PVBatchGeneral/BatchExecutionsContext';
import { BatchPlotProvider } from './components/PVBatchGeneral/BatchPlotContext';
import SessionExpiredDialog from './components/SessionExpiredDialog';
import { APP_ROUTES } from './config/routes.const';
import { useActiveSession } from './context/ActiveSessionContext';
import { ApiServiceContext } from './context/ApiServiceContext';
import { AppConfigProvider, useAppConfigContext } from './context/AppConfigContext';
import { ReadOnlyProvider } from './context/ReadOnlyContext';
import AuthGuard from './guards/AuthGuard';
import Assets from './pages/Assets/Assets';
import DataLayers from './pages/DataLayers/DataLayers';
import DataSources from './pages/DataSources/DataSources';
import ErrorPage from './pages/ErrorPage/ErrorPage';
import Instances from './pages/Instances/Instances';
import LogRevision from './pages/LogRevision/LogRevision';
import MapsVisualisation from './pages/Maps/Maps';
import Municipalities from './pages/Municipalities/Municipalities';
import Plots from './pages/Plots/Plots';
import Reports from './pages/Report/Reports';
import FetchApiService from './services/api/FetchApiService';
import theme from './theme/theme';

function ReadOnlyMapsVisualisation({ isEmbedded }: { readonly isEmbedded: boolean }) {
  return (
    <ReadOnlyProvider isEmbedded={isEmbedded}>
      <BatchExecutionsProvider>
        <BatchPlotProvider>
          <MapsVisualisation />
        </BatchPlotProvider>
      </BatchExecutionsProvider>
    </ReadOnlyProvider>
  );
}

function AppContent() {
  const { expiredActiveSession } = useActiveSession();
  const { config, loading, error } = useAppConfigContext();
  const [showCookiePreferences, setShowCookiePreferences] = useState(false);

  const apiService = useMemo(() => {
    if (config) {
      return new FetchApiService(config.apiBaseUrl);
    }
    return null;
  }, [config]);

  if (loading) {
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

  return (
    <ApiServiceContext.Provider value={apiService}>
      <ErrorBoundary>
        <Routes>
          <Route
            element={<AppScaffold onOpenCookiePreferences={() => setShowCookiePreferences(true)} />}
          >
            {/* Public routes - no auth required */}
            <Route path="/" element={<Navigate to={APP_ROUTES.MAPS_VISUALISATION} replace />} />
            <Route
              path={APP_ROUTES.MAPS}
              element={<Navigate to={APP_ROUTES.MAPS_VISUALISATION} replace />}
            />
            <Route
              path={APP_ROUTES.MAPS_VISUALISATION}
              element={<ReadOnlyMapsVisualisation isEmbedded={false} />}
            />
            <Route
              path={`${APP_ROUTES.MAPS_VISUALISATION}/:id`}
              element={<ReadOnlyMapsVisualisation isEmbedded={false} />}
            />
            <Route path={APP_ROUTES.REPORTS} element={<Reports />} />
            <Route path={APP_ROUTES.ALL_REPORTS} element={<Reports />} />
            <Route path={APP_ROUTES.INSTANCES} element={<Instances />} />
            <Route path={APP_ROUTES.INSTANCES_ALL} element={<Instances />} />

            {/* Protected routes - auth required */}
            <Route element={<AuthGuard />}>
              <Route path={APP_ROUTES.DATASOURCES} element={<DataSources />} />
              <Route path={APP_ROUTES.MUNICIPALITIES} element={<Municipalities />} />
              <Route path={APP_ROUTES.DATALAYERS} element={<DataLayers />} />
              <Route path="/dataLayers/:dataLayerId/plots" element={<Plots />} />
              <Route path="/assets" element={<Assets />} />
              <Route path="/log-revision" element={<LogRevision />} />
            </Route>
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
          <Route
            path={`${APP_ROUTES.EMBED_MAPS_VISUALISATION}/:id`}
            element={<ReadOnlyMapsVisualisation isEmbedded={true} />}
          />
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
        <AppContent />
      </ThemeProvider>
    </AppConfigProvider>
  );
}

export default App;
