// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { ExpandLess, ExpandMore } from '@mui/icons-material';
import AppsIcon from '@mui/icons-material/Apps';
import {
  Box,
  Collapse,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';

import React, { useState } from 'react';

export interface Tool {
  order: number;
  name: string;
  url: string;
  icon?: string;
}

export interface ToolGroup {
  name: string;
  order: number;
  applications: Tool[];
}

export interface ToolsMenuProps {
  readonly toolsData: {
    groups: ToolGroup[];
  };
  readonly anchorEl: null | HTMLElement;
  readonly handleClose: () => void;
}

interface OpenGroupsState {
  [key: string]: boolean;
}

const appIconSx = { minWidth: 'auto', marginRight: '8px', display: 'flex', alignItems: 'center' };

function ApplicationLink({ app }: { readonly app: Tool }) {
  const theme = useTheme();
  const isPlayVisualise = app.name.replaceAll('&amp;', '&') === 'Play & Visualise';
  return (
    <ListItemButton
      key={app.name}
      sx={{
        padding: '8px 16px',
        height: 36,
      }}
      component="a"
      href={app.url}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={`app-link-${app.name}`}
    >
      <ListItemIcon sx={appIconSx}>
        {app.icon ? (
          <Box component="img" src={app.icon} alt={app.name} sx={{ width: 24, height: 24 }} />
        ) : (
          <AppsIcon />
        )}
      </ListItemIcon>
      <ListItemText
        primary={
          isPlayVisualise ? (
            <Typography sx={{ ...theme.typography.buttonBold, color: theme.palette.primary.main }}>
              {app.name.replaceAll('&amp;', '&')}
            </Typography>
          ) : (
            <Typography
              sx={{
                ...theme.typography.titleMedium,
                fontWeight: 500,
                '.MuiListItemButton-root:hover &': {
                  fontWeight: 700,
                  color: '#2F3538',
                },
              }}
            >
              {app.name.replaceAll('&amp;', '&')}
            </Typography>
          )
        }
      />
    </ListItemButton>
  );
}

function ToolsMenu({ toolsData, anchorEl, handleClose }: ToolsMenuProps) {
  const isMenuOpen = Boolean(anchorEl);
  const groups = toolsData?.groups || [];

  const theme = useTheme();

  const groupTitleSx = {
    ...theme.typography.buttonBold,
    pl: 1,
    pr: 1,
  };

  const [openGroups, setOpenGroups] = useState<OpenGroupsState>(() => {
    const initialState: OpenGroupsState = {};
    if (groups.length > 0) {
      groups.forEach((group) => {
        initialState[group.name] = true;
      });
    }
    return initialState;
  });

  const handleGroupClick = (groupName: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  const sortedGroups = [...groups].sort((a, b) => a.order - b.order);

  return (
    <Popover
      id="tools-menu"
      anchorEl={anchorEl}
      open={isMenuOpen}
      onClose={handleClose}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      slotProps={{
        paper: {
          style: {
            width: 260,
            paddingTop: '8px',
            paddingBottom: '16px',
          },
        },
      }}
    >
      <List component="nav" sx={{ bgcolor: 'background.paper' }} aria-labelledby="tools-button">
        {sortedGroups.map((group, index) => {
          const isGroupOpen = openGroups[group.name];
          const hasApplications = group.applications?.length > 0;
          const groupTitleProps = { variant: 'body1' as const, sx: groupTitleSx };
          const isLastGroup = index === sortedGroups.length - 1;

          const collapseId = `group-collapse-${group.name.replaceAll(/\s+/g, '-')}`;

          return (
            <React.Fragment key={group.name}>
              <ListItemButton
                onClick={() => handleGroupClick(group.name)}
                aria-expanded={isGroupOpen}
                aria-controls={collapseId}
                sx={{
                  padding: '4px 8px 4px 8px',
                  height: 28,
                }}
              >
                <ListItemText primary={group.name} slotProps={{ primary: groupTitleProps }} />
                {hasApplications && (isGroupOpen ? <ExpandLess /> : <ExpandMore />)}
              </ListItemButton>
              <Collapse id={collapseId} in={isGroupOpen} timeout="auto" unmountOnExit>
                <List component="div" disablePadding>
                  {(() => {
                    const sortedApplications = [...group.applications].sort(
                      (a, b) => a.order - b.order,
                    );
                    return sortedApplications.map((app) => (
                      <ApplicationLink key={app.name} app={app} />
                    ));
                  })()}
                </List>
              </Collapse>
              {!isLastGroup && (
                <Divider
                  sx={{
                    margin: '8px 8px 0 8px',
                  }}
                />
              )}
            </React.Fragment>
          );
        })}
      </List>
    </Popover>
  );
}

export default ToolsMenu;
