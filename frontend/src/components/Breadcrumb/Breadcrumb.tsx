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
import { useLocation, useNavigate } from 'react-router-dom';
import playAndVisualize from '../../assets/images/play-and-visualise.svg';
import { useBreadcrumb } from '../../context/BreadcrumbContext';

interface BreadcrumbProps {
  readonly onToggleSidebar: () => void;
  readonly isSideBarOpen: boolean;
}

const Breadcrumb = function Breadcrumb({ onToggleSidebar, isSideBarOpen }: BreadcrumbProps) {
  const { breadcrumbs } = useBreadcrumb();
  const navigate = useNavigate();
  const location = useLocation();
  const isSmallScreen = useMediaQuery('(max-width: 1280px)');
  const isVerySmallScreen = useMediaQuery('(max-width: 600px)');

  const maxLevels = isVerySmallScreen ? -2 : -3;
  const displayBreadcrumbs = (
    isSmallScreen ? breadcrumbs.slice(0, -1).slice(maxLevels) : breadcrumbs
  ).filter((crumb) => crumb.label && crumb.label.trim() !== '');

  const handleBreadcrumbClick = (path: string) => {
    if (location.pathname === path) {
      navigate(path, { replace: true, state: { resetTimestamp: Date.now() } });
    } else {
      navigate(path);
    }
  };

  const breadcrumbItemSx = {
    maxWidth: '200px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    display: 'inline-block',
    verticalAlign: 'middle',
    '@media (max-width: 1280px)': { maxWidth: '150px' },
    '@media (max-width: 768px)': { maxWidth: '120px' },
    '@media (max-width: 600px)': { maxWidth: '80px' },
    '& p': {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
  };

  return (
    <Box
      sx={{
        minHeight: '56px',
        maxHeight: '56px',
        padding: '0 32px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: '8px',
        fontFamily: "'Open Sans', sans-serif",
        overflow: 'hidden',
        '& img': { height: '24px', width: 'auto', flexShrink: 0 },
        '@media (max-width: 1280px)': { padding: '0 24px' },
        '@media (max-width: 768px)': { padding: '0 16px', gap: '6px' },
        '@media (max-width: 600px)': { padding: '0 12px', gap: '4px' },
      }}
    >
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
        component="button"
        underline="none"
        color="inherit"
        onClick={() => handleBreadcrumbClick('/')}
        sx={{
          display: 'flex',
          alignItems: 'center',
          marginRight: '8px',
          border: 'none',
          background: 'none',
          cursor: 'pointer',
          padding: 0,
        }}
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
        maxItems={8}
        sx={{
          flex: 1,
          minWidth: 0,
          overflow: 'hidden',
          flexWrap: 'nowrap',
          display: 'flex',
          alignItems: 'center',
          marginBottom: '1px',
          '& ol': { flexWrap: 'nowrap' },
        }}
      >
        {displayBreadcrumbs.map((crumb, index) => {
          if (crumb.path !== '/' && crumb !== displayBreadcrumbs.at(-1)) {
            return (
              <Link
                component="button"
                underline="hover"
                color="inherit"
                onClick={() => handleBreadcrumbClick(crumb.path!)}
                key={crumb.path ?? index}
                sx={{
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  font: 'inherit',
                  ...breadcrumbItemSx,
                }}
              >
                <Typography sx={{ color: '#21272A' }} variant="body2">
                  {crumb.label}
                </Typography>
              </Link>
            );
          }
          return (
            <Typography
              sx={{ color: '#004494', fontWeight: 600, ...breadcrumbItemSx }}
              key={crumb.path ?? index}
              variant="body2"
            >
              {crumb.label}
            </Typography>
          );
        })}
      </Breadcrumbs>
    </Box>
  );
};

export default Breadcrumb;
