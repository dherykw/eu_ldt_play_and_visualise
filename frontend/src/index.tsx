import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter as Router } from 'react-router-dom';
import App from './App';
import './assets/styles/index.scss';
import { ActiveSessionProvider } from './context/ActiveSessionContext';
import './i18n';
import { BreadcrumbProvider } from './context/BreadcrumbContext';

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
