// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MenuIcon from '@mui/icons-material/Menu';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import { Box, Breadcrumbs, Link, Typography, useMediaQuery } from '@mui/material';
import playAndVisualize from '../../assets/images/play-and-visualise.svg';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import './Breadcrumb.scss';

interface BreadcrumbProps {
  readonly onToggleSidebar: () => void;
  readonly isSideBarOpen: boolean;
}

const Breadcrumb = function Breadcrumb({ onToggleSidebar, isSideBarOpen }: BreadcrumbProps) {
  const { breadcrumbs } = useBreadcrumb();
  const isSmallScreen = useMediaQuery('(max-width: 1280px)');
  const isVerySmallScreen = useMediaQuery('(max-width: 600px)');

  const maxLevels = isVerySmallScreen ? -2 : -3;
  const displayBreadcrumbs = isSmallScreen
    ? breadcrumbs.slice(0, -1).slice(maxLevels)
    : breadcrumbs;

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
      <Breadcrumbs
        aria-label="breadcrumb"
        separator="/"
        className="breadcrumb-items"
        maxItems={8}
        sx={{ flexWrap: 'nowrap', display: 'flex', alignItems: 'center', marginBottom: '1px' }}
      >
        {displayBreadcrumbs.map((crumb) => {
          if (crumb.path !== '/' && crumb !== displayBreadcrumbs.at(-1)) {
            return (
              <Link
                underline="hover"
                color="inherit"
                href={crumb.path}
                key={crumb.path}
                className="breadcrumb-link"
              >
                <Typography key={crumb.path} sx={{ color: '#21272A' }} variant="body2">
                  {crumb.label}
                </Typography>
              </Link>
            );
          }
          return (
            <Typography
              sx={{ color: '#004494', fontWeight: 600 }}
              key={crumb.path}
              variant="body2"
              className="breadcrumb-current"
            >
              {crumb.label}
            </Typography>
          );
        })}
      </Breadcrumbs>
    </div>
  );
};

export default Breadcrumb;
