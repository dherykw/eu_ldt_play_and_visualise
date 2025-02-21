import React, { useState } from 'react';
import LogoURL from '../assets/images/logo.png';
import '../assets/styles/App.css';

var unused

const App: React.FC = function app() {
  const [count, setCount] = useState(0);

  return (
    <div className="App">
      <div className="Logo">
        <a href="logo" target="_self">
          <img src={LogoURL} className="" alt="Play & Visualise logo" />
        </a>
      </div>
      <h1>EU LDT Play & Visualise (Vite + React)</h1>
      <div className="card">
        <button onClick={() => setCount((newCount) => newCount + 1)} type="button">
          count is {count}
        </button>
      </div>
    </div>
  );
};

export default App;
