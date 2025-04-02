import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './assets/styles/index.scss';
import App from './components/App';
import AppScaffold from './components/AppScaffold/AppScaffold';
import './i18n';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppScaffold>
      <App />
    </AppScaffold>
  </StrictMode>,
);
