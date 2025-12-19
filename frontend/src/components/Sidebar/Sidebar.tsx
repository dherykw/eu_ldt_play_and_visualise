// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';
import { ACCESS_PERMISSIONS, APP_ROUTES } from '../../config/routes.const';
import { useActiveSession } from '../../context/ActiveSessionContext';
import './Sidebar.scss';

interface SidebarItem {
  to: string;
  translationKey: string;
  icon: React.ElementType;
  testId: string;
  requiredRoles: string[];
}

export const sidebarItems: SidebarItem[] = [
  {
    to: APP_ROUTES.MAPS_VISUALISATION,
    translationKey: 'sidebar.maps',
    icon: MapOutlinedIcon,
    testId: 'maps_sidebar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN],
  },
  {
    to: APP_ROUTES.MUNICIPALITIES,
    translationKey: 'sidebar.municipalities',
    icon: MyLocationIcon,
    testId: 'municipalities_sidebar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN],
  },
  {
    to: APP_ROUTES.ALL_REPORTS,
    translationKey: 'sidebar.reports',
    icon: AssignmentOutlinedIcon,
    testId: 'reports_sidebar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN],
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
              location.pathname === APP_ROUTES.PLOTS ||
              (location.pathname.includes('/maps/') && location.pathname.includes('/reports')));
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
