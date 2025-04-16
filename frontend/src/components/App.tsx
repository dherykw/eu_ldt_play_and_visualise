import React from 'react';
import '../assets/styles/App.css';
import { useActiveSession } from '../context/ActiveSessionContext';
import { SessionExpiredDialog } from './SessionExpiredDialog';

const App: React.FC = function app() {
  const { expiredActiveSession } = useActiveSession(); 

  return (
    <div className="App">
      <h1>EU LDT Play & Visualise (Vite + React)</h1>
      {/* <div className="card">{JSON.stringify(user)}</div> */}
      {/* {expiredActiveSession ? <SessionExpiredDialog></SessionExpiredDialog> : null} */}
      <SessionExpiredDialog open={expiredActiveSession}></SessionExpiredDialog>
    </div>
  );
};

export default App;