import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter as Router } from 'react-router-dom';
import App from './App';
import './assets/styles/index.scss';
import { ActiveSessionProvider } from './context/ActiveSessionContext';
import './i18n';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ActiveSessionProvider>
      <Router>
        <App />
      </Router>
    </ActiveSessionProvider>
  </StrictMode>,
);
