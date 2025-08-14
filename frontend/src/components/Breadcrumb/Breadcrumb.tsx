import { useTranslation } from 'react-i18next';
import { Breadcrumbs, Link, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import playAndVisualize from '../../assets/images/play-and-visualize.svg';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import './Breadcrumb.scss';

const Breadcrumb = function Breadcrumb() {
  const { t } = useTranslation();
  const { breadcrumbs } = useBreadcrumb();

  const customSeparator = <ArrowBackIcon fontSize="small" />;

  return (
    <div className="breadcrumb">
      <Breadcrumbs aria-label="breadcrumb" separator={customSeparator}>
        <Link
          underline="hover"
          color="inherit"
          href="/"
          sx={{ display: 'flex', alignItems: 'center' }}
        >
          <img
            src={playAndVisualize}
            alt="Play & Visualize"
            // Add some space if there are more breadcrumbs
            style={{ marginRight: breadcrumbs.length > 0 ? '8px' : '0' }}
          />
        </Link>

        {/* Map through the breadcrumbs from context */}
        {breadcrumbs.map((crumb) => {
          // Render a Link for all but the last crumb
          if (crumb.path !== '/' && crumb !== breadcrumbs[breadcrumbs.length - 1]) {
            return (
              <Link underline="hover" color="inherit" href={crumb.path} key={crumb.path}>
                {t(crumb.label)}
              </Link>
            );
          }
          return (
            <Typography sx={{ color: 'text.primary' }} key={crumb.path} variant="body2">
              {t(crumb.label)}
            </Typography>
          );
        })}
      </Breadcrumbs>
    </div>
  );
};

export default Breadcrumb;
