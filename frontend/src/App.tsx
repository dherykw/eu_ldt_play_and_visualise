import { useState } from 'react';
import LDT_PAV_Logo from '../public/assets/favicon.png';
import './styles/App.css';

function App() {
  const [count, setCount] = useState(0);

  return (
    <>
      <div>
        <a href="logo" target="_self">
          <img src={LDT_PAV_Logo} className="" alt="Play & Visualise logo" />
        </a>
      </div>
      <h1>EU LDT Play & Visualise (Vite + React)</h1>
      <div className="card">
        <button onClick={() => setCount((newCount) => newCount + 1)} type="button">
          count is
          {count}
        </button>
      </div>
    </>
  );
}

export default App;
