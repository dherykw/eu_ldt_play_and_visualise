import React from 'react';

import '../assets/styles/App.css';
import useAuth from '../hooks/useAuth';

const App: React.FC = function app() {
  const { user } = useAuth();

  return (
    <div className="App">
      <h1>EU LDT Play & Visualise (Vite + React)</h1>
      <div className="card">{JSON.stringify(user)}</div>
    </div>
  );
};

export default App;
