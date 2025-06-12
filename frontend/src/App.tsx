import { useMemo } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { CircularProgress, Box } from '@mui/material';
import AppScaffold from './components/AppScaffold/AppScaffold';
import CookieBanner from './components/CookieBanner/CookieBanner';
import SessionExpiredDialog from './components/SessionExpiredDialog';
import { useActiveSession } from './context/ActiveSessionContext';
import { ApiServiceContext } from './context/ApiServiceContext';
import FetchApiService from './services/api/FetchApiService';
import { APP_ROUTES } from './config/routes.const';
import AuthGuard from './guards/AuthGuard';
import APPs from './pages/APPs/APPs';
import Assets from './pages/Assets/Assets';
import { Dashboard } from './pages/Dashboard/Dashboard';
import ErrorPage from './pages/ErrorPage/ErrorPage';
import Layout from './pages/Layout/Layout';
import LogRevision from './pages/LogRevision/LogRevision';
import DataSources from './pages/DataSources/DataSources';
import { useAppConfig } from './hooks/useAppConfig';

function App() {
  const { expiredActiveSession } = useActiveSession();
  const { config, loading, error } = useAppConfig();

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
    <>
      <ApiServiceContext.Provider value={apiService}>
        <Routes>
          <Route element={<AuthGuard />}>
            <Route element={<AppScaffold />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path={APP_ROUTES.DATASOURCES} element={<DataSources />} />
              <Route path="/layout" element={<Layout />} />
              <Route path="/apps" element={<APPs />} />
              <Route path="/assets" element={<Assets />} />
              <Route path="/log-revision" element={<LogRevision />} />
            </Route>
          </Route>

          <Route path="/404" element={<ErrorPage code={404} />} />
          <Route path="/500" element={<ErrorPage code={500} />} />
          <Route path="/not-found" element={<ErrorPage code={404} />} />
          <Route path="/internal-server-error" element={<ErrorPage code={500} />} />

          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </ApiServiceContext.Provider>
      <SessionExpiredDialog open={expiredActiveSession} />
      <CookieBanner />
    </>
  );
}

export default App;
