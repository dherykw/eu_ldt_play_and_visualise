import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MenuIcon from '@mui/icons-material/Menu';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import { Box, Breadcrumbs, Link, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import playAndVisualize from '../../assets/images/play-and-visualise.svg';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import './Breadcrumb.scss';

interface BreadcrumbProps {
  readonly onToggleSidebar: () => void;
  readonly isSideBarOpen: boolean;
}

const Breadcrumb = function Breadcrumb({ onToggleSidebar, isSideBarOpen }: BreadcrumbProps) {
  const { t } = useTranslation();
  const { breadcrumbs } = useBreadcrumb();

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
      <Link
        underline="none"
        color="inherit"
        href="/"
        sx={{ display: 'flex', alignItems: 'center', marginRight: '8px' }}
      >
        <img
          src={playAndVisualize}
          alt="Play & Visualize"
          // Add some space if there are more breadcrumbs
          style={{ marginRight: breadcrumbs.length > 0 ? '8px' : '0' }}
        />
        <Typography
          sx={{
            color: '#2F3538',
            fontWeight: 600,
            lineHeight: '24px',
            letterSpacing: '0.15px',
          }}
        >
          Play & Visualise
        </Typography>
      </Link>
      <ArrowBackIcon fontSize="inherit" sx={{ fontSize: '14px' }} />
      <Breadcrumbs aria-label="breadcrumb" separator="/">
        {/* Map through the breadcrumbs from context */}
        {breadcrumbs.map((crumb) => {
          // Render a Link for all but the last crumb
          if (crumb.path !== '/' && crumb !== breadcrumbs[breadcrumbs.length - 1]) {
            return (
              <Link underline="hover" color="inherit" href={crumb.path} key={crumb.path}>
                <Typography key={crumb.path} sx={{ color: '#21272A' }} variant="body2">
                  {t(crumb.label)}
                </Typography>
              </Link>
            );
          }
          return (
            <Typography sx={{ color: '#004494', fontWeight: 600 }} key={crumb.path} variant="body2">
              {t(crumb.label)}
            </Typography>
          );
        })}
      </Breadcrumbs>
    </div>
  );
};

export default Breadcrumb;
