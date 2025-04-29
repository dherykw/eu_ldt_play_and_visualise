import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// import MainRouter from './MainRouter';
import { BrowserRouter as Router } from 'react-router-dom';
// import AppScaffold from './components/AppScaffold/AppScaffold';
import App from './App';

import './assets/styles/index.scss';
import './i18n';

createRoot(document.getElementById('root')!).render(
  // <StrictMode>
  //   <MainRouter>
  //     <AppScaffold />
  //   </MainRouter>
  // </StrictMode>,
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>
);
