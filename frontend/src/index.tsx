import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter as Router } from 'react-router-dom';
import App from './App';
import './assets/styles/_buttons.scss';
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
