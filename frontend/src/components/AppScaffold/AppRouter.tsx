import { Navigate, Route, Routes } from 'react-router-dom';
import LogRevision from '../LogRevision/LogRevision';
import Dashboard from '../Dashboard/Dashboard';
import Layout from '../Layout/Layout';
import APPs from '../APPs/APPs';
import Assets from '../Assets/Assets';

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
