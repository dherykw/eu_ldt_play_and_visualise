import React from 'react';
import './AppScaffold.scss';
import Toolbar from './components/Toolbar/Toolbar';
import Breadcrumb from './components/Breadcrumb/Breadcrumb';

interface Props {
  children: React.ReactNode;
}

const AppScaffold: React.FC<Props> = function appScaffold({ children }) {
  return (
    <div className="app-scaffold-container">
      <Toolbar />
      <Breadcrumb />

      <div className="wrapper">
        <div className="sidebar">
          <div>Item 1</div>
          <div>Item 2</div>
          <div>Item 3</div>
        </div>
        <div className="app-container">{children}</div>
      </div>
    </div>
  );
};

export default AppScaffold;
