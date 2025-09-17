import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MenuIcon from '@mui/icons-material/Menu';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import { Box, Breadcrumbs, Link, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import playAndVisualize from '../../assets/images/play-and-visualize.svg';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import './Breadcrumb.scss';

interface BreadcrumbProps {
  readonly onToggleSidebar: () => void;
  readonly isSideBarOpen: boolean;
}

const Breadcrumb = function Breadcrumb({ onToggleSidebar, isSideBarOpen }: BreadcrumbProps) {
  const { t } = useTranslation();
  const { breadcrumbs } = useBreadcrumb();

  const customSeparator = <ArrowBackIcon fontSize="small" />;

  return (
    <div className="breadcrumb">
      <Box
        sx={{
          display: { xs: 'block', lg: 'none' },
          '@media (min-width: 1025px)': {
            display: 'none',
          },
          marginRight: '8px',
        }}
      >
        {isSideBarOpen ? (
          <MenuOpenIcon
            onClick={onToggleSidebar}
            sx={{
              color: '#004494',
              cursor: 'pointer',
              '&:hover': {
                color: 'primary.main',
              },
            }}
          />
        ) : (
          <MenuIcon
            onClick={onToggleSidebar}
            sx={{
              color: '#004494',
              cursor: 'pointer',
              '&:hover': {
                color: 'primary.main',
              },
            }}
          />
        )}
      </Box>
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
