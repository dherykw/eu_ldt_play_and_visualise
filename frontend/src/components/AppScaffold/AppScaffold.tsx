import './AppScaffold.scss';
import Toolbar from './components/Toolbar/Toolbar';
import Breadcrumb from './components/Breadcrumb/Breadcrumb';
import AppRouter from './AppRouter';
import Sidebar from './components/Sidebar/Sidebar';

const AppScaffold = function appScaffold() {
  return (
    <div className="app-scaffold-container">
      <Toolbar />
      <Breadcrumb />

      <div className="wrapper">
        <Sidebar />
        <div className="app-container">
          <AppRouter />
        </div>
      </div>
    </div>
  );
};

export default AppScaffold;
