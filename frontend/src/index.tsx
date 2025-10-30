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
import { BrowserRouter as Router } from 'react-router-dom';
import App from './App';
import { ActiveSessionProvider } from './context/ActiveSessionContext';
import { BreadcrumbProvider } from './context/BreadcrumbContext';
import './i18n';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ActiveSessionProvider>
      <BreadcrumbProvider>
        <Router>
          <App />
        </Router>
      </BreadcrumbProvider>
    </ActiveSessionProvider>
  </StrictMode>,
);
