// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import { Box, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';
import { ACCESS_PERMISSIONS, APP_ROUTES } from '../../config/routes.const';
import { useActiveSession } from '../../context/ActiveSessionContext';
import {
  sidebarIconContainerSx,
  sidebarItemSx,
  sidebarLabelMultiwordSx,
  sidebarLabelSinglewordSx,
  sidebarNavSx,
} from './SidebarStyles';

import { canNavigate, useDeploymentExtensions } from '../../extensions/DeploymentExtensions';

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

const icons = {
  map: MapOutlinedIcon,
  municipality: MyLocationIcon,
  reports: AssignmentOutlinedIcon,
  sources: FormatListBulletedIcon,
  layers: LayersOutlinedIcon,
};

const Sidebar = function Sidebar() {
  const { t } = useTranslation();
  const { user } = useActiveSession();
  const location = useLocation();
  const { modules, configured, municipality } = useDeploymentExtensions();

  const userHasRequiredRole = (requiredRoles: string[]) => {
    if (!user?.roles) {
      return false;
    }
    return requiredRoles.some((role) => user.roles.includes(role));
  };

  const isItemVisible = (item: SidebarItem) => {
    if (item.to === APP_ROUTES.MAPS_VISUALISATION || item.to === APP_ROUTES.ALL_REPORTS) {
      return true;
    }
    return userHasRequiredRole(item.requiredRoles);
  };

  const extensionLinks: SidebarItem[] = modules.flatMap(({ routes }) => routes.flatMap((route) =>
    route.navigation && canNavigate(route, user) ? [{
      to: route.path,
      translationKey: route.navigation.label,
      icon: icons[route.navigation.icon ?? 'municipality'],
      testId: route.navigation.testId,
      requiredRoles: [],
    }] : [],
  ));
  const links = configured
    ? extensionLinks
    : sidebarItems;

  return (
    <Box component="nav" sx={sidebarNavSx}>
      {links.map((item) => {
        if (extensionLinks.includes(item) || isItemVisible(item)) {
          const isMapsParent =
            item.to === APP_ROUTES.MAPS_VISUALISATION &&
            location.pathname.startsWith('/maps_visualisation/');

          const isReportsActive =
            item.to === APP_ROUTES.ALL_REPORTS && location.pathname.startsWith('/reports/');

          return (
            <NavLink
              key={item.to}
              to={municipality ? { pathname: item.to, search: new URLSearchParams({ municipality }).toString() } : item.to}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              {({ isActive }) => {
                const active = isActive || isMapsParent || isReportsActive;
                const label = t(item.translationKey);
                const isMultiword = label.includes(' ');
                const isTooLong = label.length >= 14;

                return (
                  <Box
                    data-testid={item.testId}
                    data-active={active ? 'true' : undefined}
                    sx={sidebarItemSx(active)}
                  >
                    <Box sx={sidebarIconContainerSx(active)}>
                      <item.icon />
                    </Box>
                    {isMultiword ? (
                      <Box component="span" sx={sidebarLabelMultiwordSx}>
                        {label}
                      </Box>
                    ) : (
                      <Tooltip title={isTooLong ? label : ''} placement="right">
                        <Box component="span" sx={sidebarLabelSinglewordSx}>
                          {label}
                        </Box>
                      </Tooltip>
                    )}
                  </Box>
                );
              }}
            </NavLink>
          );
        }
        return null;
      })}
    </Box>
  );
};

export default Sidebar;
