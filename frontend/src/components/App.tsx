import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import LogoURL from '../assets/images/logo.png';

import '../assets/styles/App.css';
import { CookieBanner } from './CookieBanner/CookieBanner';

const App: React.FC = function app() {
  const [count, setCount] = useState(0);
  const { t } = useTranslation();
  return (
    <div className="App">
      <div className="Logo">
        <a href="logo" target="_self">
          <img src={LogoURL} className="" alt="Play & Visualise logo" /> 
        </a>
      </div>
      <CookieBanner></CookieBanner>
      <h1>EU LDT Play & Visualise (Vite + React)</h1>
      <div className="card">
        <button onClick={() => setCount((newCount) => newCount + 1)} type="button">
          {t('app.count_is', { count })}
        </button>
      </div>
    </div>
  );
};

export default App;
