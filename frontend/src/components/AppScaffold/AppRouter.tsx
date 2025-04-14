import { Navigate, Route, Routes } from 'react-router-dom';
import LogRevision from '../pages/LogRevision/LogRevision';
import Dashboard from '../pages/Dashboard/Dashboard';
import Layout from '../pages/Layout/Layout';
import APPs from '../pages/APPs/APPs';
import Assets from '../pages/Assets/Assets';

const AppRouter = function appRouter() {
  return (
    <Routes>
      <Route path="dashboard" element={<Dashboard />} />
      <Route path="layout" element={<Layout />} />
      <Route path="apps" element={<APPs />} />
      <Route path="assets" element={<Assets />} />
      <Route path="log-revision" element={<LogRevision />} />
      <Route path="*" element={<Navigate to="/not-found" replace />} />
    </Routes>
  );
};

export default AppRouter;
