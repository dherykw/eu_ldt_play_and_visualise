import { Outlet } from 'react-router-dom';
import './AppScaffold.scss';
import Breadcrumb from './components/Breadcrumb/Breadcrumb';
import Sidebar from './components/Sidebar/Sidebar';
import Toolbar from './components/Toolbar/Toolbar';

const AppScaffold = function appScaffold() {
  return (
    <div className="app-scaffold-container">
      <Toolbar />
      <Breadcrumb />
      <div className="wrapper">
        <Sidebar />
        <div className="app-container">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AppScaffold;
