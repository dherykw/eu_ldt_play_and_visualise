import { useMemo } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppScaffold from './components/AppScaffold/AppScaffold';
import CookieBanner from './components/CookieBanner/CookieBanner';
import SessionExpiredDialog from './components/SessionExpiredDialog';
import { useActiveSession } from './context/ActiveSessionContext';
import { ApiServiceContext } from './context/ApiServiceContext'; // Import ApiServiceContext
import FetchApiService from './services/api/FetchApiService'; // Import FetchApiService
import { APP_ROUTES } from './config/routes.const';
import AuthGuard from './guards/AuthGuard';
import APPs from './pages/APPs/APPs';
import Assets from './pages/Assets/Assets';
import { Dashboard } from './pages/Dashboard/Dashboard';
import ErrorPage from './pages/ErrorPage/ErrorPage';
import Layout from './pages/Layout/Layout';
import LogRevision from './pages/LogRevision/LogRevision';
import DataSources from './pages/DataSources/DataSources';

function App() {
  const { expiredActiveSession } = useActiveSession();

  // Instantiate the API service. @todo: get the URL from config
  const apiService = useMemo(() => new FetchApiService('http://localhost:3000/api'), []);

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
