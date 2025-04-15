import React from 'react';
import '../assets/styles/App.css';
import { useActiveSession } from '../context/ActiveSessionContext';
import { refreshTokens } from '../services/auth.service';
import { SessionExpiredDialog } from './SessionExpiredDialog';

const App: React.FC = function app() {
  const { expiredActiveSession } = useActiveSession(); 

  const handleRefreshTokens = async () => {
    try {
      const response = await refreshTokens();
      console.log('Tokens refrescados:', response);
    } catch (error) {
      console.error('Error al refrescar los tokens:', error);
    }
  };

  return (
    <div className="App">
      <h1>EU LDT Play & Visualise (Vite + React)</h1>
      {/* <div className="card">{JSON.stringify(user)}</div> */}
      {expiredActiveSession ? <SessionExpiredDialog></SessionExpiredDialog> : null}
      <button onClick={handleRefreshTokens}>Refrescar Tokens</button>
    </div>
  );
};

export default App;