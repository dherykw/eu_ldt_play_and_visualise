import React from 'react';
import { BrowserRouter, Route } from 'react-router-dom';
import RoutesWithErrorHandling from './RoutesWithErrorHandling';
import App from './components/App';
import AuthGuard from './guards/AuthGuard';

const AppRouter: React.FC = function appRouter() {
  return (
    <BrowserRouter>
      <RoutesWithErrorHandling>
        <Route element={<AuthGuard />}>
          <Route path="/" element={<App />} />
        </Route>
      </RoutesWithErrorHandling>
    </BrowserRouter>
  );
};

export default AppRouter;
