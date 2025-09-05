/* eslint-disable operator-linebreak */
import './Sidebar.scss';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import AddChartOutlinedIcon from '@mui/icons-material/AddchartOutlined';
import ViewInArOutlinedIcon from '@mui/icons-material/ViewInArOutlined';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import ScatterPlotOutlinedIcon from '@mui/icons-material/ScatterPlotOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import { ACCESS_PERMISSIONS, APP_ROUTES } from '../../config/routes.const';
import { useActiveSession } from '../../context/ActiveSessionContext';

interface SidebarItem {
  to: string;
  translationKey: string;
  icon: React.ElementType;
  testId: string;
  requiredRoles: string[];
}

export const sidebarItems: SidebarItem[] = [
  {
    to: '/dashboard',
    translationKey: 'sidebar.dashboard',
    icon: HomeOutlinedIcon,
    testId: 'dashboard_sidebar_link',
    requiredRoles: [ACCESS_PERMISSIONS.USER, ACCESS_PERMISSIONS.ADMIN],
  },
  {
    to: APP_ROUTES.MUNICIPALITIES,
    translationKey: 'sidebar.municipalities',
    icon: MyLocationIcon,
    testId: 'municipalities_sidebar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN],
  },
  {
    to: APP_ROUTES.DATASOURCES,
    translationKey: 'sidebar.datasources',
    icon: FormatListBulletedIcon,
    testId: 'datasources_sidebar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN],
  },
  {
    to: APP_ROUTES.DATALAYERS,
    translationKey: 'maps.datalayers',
    icon: LayersOutlinedIcon,
    testId: 'datalayers_mapsbar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN],
  },
  {
    to: APP_ROUTES.PLOTS,
    translationKey: 'maps.plots',
    icon: ScatterPlotOutlinedIcon,
    testId: 'plots_mapsbar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN],
  },
  {
    to: APP_ROUTES.MAPS_VISUALISATION,
    translationKey: 'sidebar.maps',
    icon: MapOutlinedIcon,
    testId: 'maps_sidebar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN],
  },
  {
    to: '/assets',
    translationKey: 'sidebar.assets',
    icon: AddChartOutlinedIcon,
    testId: 'assets_sidebar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN],
  },
  {
    to: '/log-revision',
    translationKey: 'sidebar.log_revision',
    icon: ViewInArOutlinedIcon,
    testId: 'log_revision_sidebar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN],
  },
];

const Sidebar = function Sidebar() {
  const { t } = useTranslation();
  const { user } = useActiveSession();
  const location = useLocation();

  const userHasRequiredRole = (requiredRoles: string[]) => {
    if (!user?.roles) {
      return false;
    }
    return requiredRoles.some((role) => user.roles.includes(role));
  };

  return (
    <nav className="sidebar">
      {sidebarItems.map((item) => {
        if (userHasRequiredRole(item.requiredRoles)) {
          const isMapsParent =
            item.to === APP_ROUTES.MAPS &&
            (location.pathname.startsWith(APP_ROUTES.MAPS_VISUALISATION) ||
              location.pathname === APP_ROUTES.DATALAYERS ||
              location.pathname === APP_ROUTES.PLOTS);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive || isMapsParent ? 'active-link' : '')}
            >
              <div className="item" data-testid={item.testId}>
                <div className="icon-container">
                  <item.icon />
                </div>
                <span>{t(item.translationKey)}</span>
              </div>
            </NavLink>
          );
        }
        return null;
      })}
    </nav>
  );
};

export default Sidebar;
