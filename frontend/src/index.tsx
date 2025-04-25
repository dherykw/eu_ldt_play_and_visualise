import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import MainRouter from './MainRouter';
import AppScaffold from './components/AppScaffold/AppScaffold';
import './assets/styles/index.scss';
import './i18n';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MainRouter>
      <AppScaffold />
    </MainRouter>
  </StrictMode>,
);
