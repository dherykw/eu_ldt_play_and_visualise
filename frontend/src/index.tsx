import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './assets/styles/index.scss';
import AppScaffold from './components/AppScaffold/AppScaffold';
import MainRouter from './MainRouter';
import './i18n';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MainRouter>
      <AppScaffold />
    </MainRouter>
  </StrictMode>,
);
