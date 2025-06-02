import './Sidebar.scss';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import DataSaverOffOutlinedIcon from '@mui/icons-material/DataSaverOffOutlined';
import AddChartOutlinedIcon from '@mui/icons-material/AddchartOutlined';
import ViewInArOutlinedIcon from '@mui/icons-material/ViewInArOutlined';
import WidgetsOutlinedIcon from '@mui/icons-material/WidgetsOutlined';
import { APP_ROUTES } from '../../config/routes.const';

const Sidebar = function sidebar() {
  const { t } = useTranslation();

  return (
    <nav className="sidebar" data-testid="sidebar">
      <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'active-link' : '')}>
        <div className="item" data-testid="dashboard-sidebar-link">
          <div className="icon-container">
            <HomeOutlinedIcon />
          </div>
          <span>{t('sidebar.dashboard')}</span>
        </div>
      </NavLink>

      <NavLink
        to={APP_ROUTES.DATASOURCES}
        className={({ isActive }) => (isActive ? 'active-link' : '')}
      >
        <div className="item" data-testid="datasources-sidebar-link">
          <div className="icon-container">
            <WidgetsOutlinedIcon />
          </div>
          <span>{t('sidebar.datasources')}</span>
        </div>
      </NavLink>

      <NavLink to="/layout" className={({ isActive }) => (isActive ? 'active-link' : '')}>
        <div className="item" data-testid="layout-sidebar-link">
          <div className="icon-container">
            <WidgetsOutlinedIcon />
          </div>
          <span>{t('sidebar.layout')}</span>
        </div>
      </NavLink>

      <NavLink to="/apps" className={({ isActive }) => (isActive ? 'active-link' : '')}>
        <div className="item" data-testid="apps-sidebar-link">
          <div className="icon-container">
            <DataSaverOffOutlinedIcon />
          </div>
          <span>{t('sidebar.apps')}</span>
        </div>
      </NavLink>

      <NavLink to="/assets" className={({ isActive }) => (isActive ? 'active-link' : '')}>
        <div className="item" data-testid="assets-sidebar-link">
          <div className="icon-container">
            <AddChartOutlinedIcon />
          </div>
          <span>{t('sidebar.assets')}</span>
        </div>
      </NavLink>

      <NavLink to="/log-revision" className={({ isActive }) => (isActive ? 'active-link' : '')}>
        <div className="item" data-testid="log_revision-sidebar-link">
          <div className="icon-container">
            <ViewInArOutlinedIcon />
          </div>
          <span>{t('sidebar.log_revision')}</span>
        </div>
      </NavLink>
    </nav>
  );
};

export default Sidebar;
