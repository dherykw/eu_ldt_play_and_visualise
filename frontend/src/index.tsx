// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Anthony Leon
 *   Elena Mengual Mesa
 *   Alonso Gragera
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
  RouterProvider,
} from 'react-router-dom';
import App from './App';
import { ActiveSessionProvider } from './context/ActiveSessionContext';
import { BreadcrumbProvider } from './context/BreadcrumbContext';
import './i18n';

const urlParams = new URLSearchParams(globalThis.location.search);
if (urlParams.has('auth')) {
  sessionStorage.setItem('auth_callback', 'true');
  urlParams.delete('auth');
  const cleanUrl = urlParams.toString()
    ? `${globalThis.location.pathname}?${urlParams.toString()}`
    : globalThis.location.pathname;
  globalThis.history.replaceState({}, '', cleanUrl);
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route
      path="*"
      element={
        <ActiveSessionProvider>
          <BreadcrumbProvider>
            <App />
          </BreadcrumbProvider>
        </ActiveSessionProvider>
      }
    />,
  ),
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
