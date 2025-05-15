import { useTranslation } from 'react-i18next';
import { Breadcrumbs, Link, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import playAndVisualize from '../../assets/images/play-and-visualize.svg';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import './Breadcrumb.scss';

export const Breadcrumb: React.FC = () => {
  const { t } = useTranslation();
  const { breadcrumbs } = useBreadcrumb();

  // Custom separator: a left-pointing arrow icon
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
        {breadcrumbs.map((crumb, index) =>
          // Render a Link for all but the last crumb
          index < breadcrumbs.length - 1 ? (
            <Link
              underline="hover"
              color="inherit"
              href={crumb.path}
              key={`${crumb.path}-${index}`}
            >
              {t(crumb.label)}
            </Link>
          ) : (
            // Render Typography for the last (current) crumb
            <Typography
              sx={{ color: 'text.primary' }}
              key={`${crumb.path}-${index}`}
              variant="body2"
            >
              {t(crumb.label)}
            </Typography>
          ),
        )}
      </Breadcrumbs>
    </div>
  );
};

export default Breadcrumb;
