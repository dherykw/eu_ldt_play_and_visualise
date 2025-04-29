import { Outlet } from 'react-router-dom';
import Breadcrumb from '../Breadcrumb/Breadcrumb';
import Sidebar from '../Sidebar/Sidebar';
import Toolbar from '../Toolbar/Toolbar';
import './AppScaffold.scss';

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
