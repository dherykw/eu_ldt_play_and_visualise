import './Sidebar.scss';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import DataSaverOffOutlinedIcon from '@mui/icons-material/DataSaverOffOutlined';
import AddChartOutlinedIcon from '@mui/icons-material/AddchartOutlined';
import ViewInArOutlinedIcon from '@mui/icons-material/ViewInArOutlined';
import WidgetsOutlinedIcon from '@mui/icons-material/WidgetsOutlined';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import { APP_ROUTES } from '../../config/routes.const';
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
    requiredRoles: ['User', 'Admin'],
  },
  {
    to: APP_ROUTES.MUNICIPALITIES,
    translationKey: 'sidebar.municipalities',
    icon: MyLocationIcon,
    testId: 'municipalities_sidebar_link',
    requiredRoles: ['Admin'],
  },
  {
    to: APP_ROUTES.DATASOURCES,
    translationKey: 'sidebar.datasources',
    icon: FormatListBulletedIcon,
    testId: 'datasources_sidebar_link',
    requiredRoles: ['Admin'],
  },
  {
    to: APP_ROUTES.DATALAYERS,
    translationKey: 'sidebar.datalayers',
    icon: WidgetsOutlinedIcon,
    testId: 'datalayers_sidebar_link',
    requiredRoles: ['Admin', 'Technician'],
  },
  {
    to: '/layout',
    translationKey: 'sidebar.layout',
    icon: WidgetsOutlinedIcon,
    testId: 'layout_sidebar_link',
    requiredRoles: ['Admin'],
  },
  {
    to: '/apps',
    translationKey: 'sidebar.apps',
    icon: DataSaverOffOutlinedIcon,
    testId: 'apps_sidebar_link',
    requiredRoles: ['User', 'Admin'],
  },
  {
    to: '/assets',
    translationKey: 'sidebar.assets',
    icon: AddChartOutlinedIcon,
    testId: 'assets_sidebar_link',
    requiredRoles: ['Admin'],
  },
  {
    to: '/log-revision',
    translationKey: 'sidebar.log_revision',
    icon: ViewInArOutlinedIcon,
    testId: 'log_revision_sidebar_link',
    requiredRoles: ['Admin'],
  },
];

const Sidebar = function sidebar() {
  const { t } = useTranslation();
  const { user } = useActiveSession();

  const userHasRequiredRole = (requiredRoles: string[]) => {
    if (!user || !user.roles) {
      return false;
    }
    return requiredRoles.some((role) => user.roles.includes(role));
  };

  return (
    <nav className="sidebar">
      {sidebarItems.map((item) => {
        if (userHasRequiredRole(item.requiredRoles)) {
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'active-link' : '')}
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
