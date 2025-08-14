import './Mapsbar.scss';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import ScatterPlotOutlinedIcon from '@mui/icons-material/ScatterPlotOutlined';
import { ACCESS_PERMISSIONS, APP_ROUTES } from '../../config/routes.const';
import { useActiveSession } from '../../context/ActiveSessionContext';

interface MapsbarItem {
  to: string;
  translationKey: string;
  icon: React.ElementType;
  testId: string;
  requiredRoles: string[];
}

export const mapsbarItems: MapsbarItem[] = [
  {
    to: APP_ROUTES.MAPS_VISUALISATION,
    translationKey: 'maps.maps_visualisation',
    icon: MapOutlinedIcon,
    testId: 'maps_visualisation_mapsbar_link',
    requiredRoles: [ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN],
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
];

const Mapsbar = function Mapsbar() {
  const { t } = useTranslation();
  const { user } = useActiveSession();

  const userHasRequiredRole = (requiredRoles: string[]) => {
    if (!user?.roles) {
      return false;
    }
    return requiredRoles.some((role) => user.roles.includes(role));
  };

  return (
    <nav className="mapsbar">
      <div className="section-title">{t('sidebar.maps')}</div>
      {mapsbarItems.map((item) => {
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

export default Mapsbar;
