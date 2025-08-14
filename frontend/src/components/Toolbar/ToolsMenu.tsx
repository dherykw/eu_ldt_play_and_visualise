import React, { useState } from 'react';
import {
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  Menu,
  Box,
} from '@mui/material';
import { ExpandLess, ExpandMore } from '@mui/icons-material';
import AppsIcon from '@mui/icons-material/Apps';

// --- Type Definitions ---

export interface Tool {
  order: number;
  name: string;
  url: string;
  icon?: string; // Optional icon in base64 format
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

// --- Style Definitions ---

const appIconSx = { minWidth: 'auto', marginRight: '16px', display: 'flex', alignItems: 'center' };
const groupTitleSx = { fontWeight: 'medium' };

// --- Sub-components ---

function ApplicationLink({ app }: { readonly app: Tool }) {
  return (
    <ListItemButton
      key={app.name}
      sx={{ pl: 4 }}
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
      <ListItemText primary={app.name} />
    </ListItemButton>
  );
}

// --- Main Component ---

function ToolsMenu({ toolsData, anchorEl, handleClose }: ToolsMenuProps) {
  const isMenuOpen = Boolean(anchorEl);
  const groups = toolsData?.groups || [];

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
    <Menu
      id="tools-menu"
      anchorEl={anchorEl}
      open={isMenuOpen}
      onClose={handleClose}
      slotProps={{
        list: { 'aria-labelledby': 'tools-button' },
        paper: { style: { minWidth: 280 } },
      }}
    >
      <List component="nav" sx={{ bgcolor: 'background.paper' }}>
        {sortedGroups.map((group) => {
          const isGroupOpen = openGroups[group.name];
          const hasApplications = group.applications?.length > 0;
          const groupTitleProps = { variant: 'body1' as const, sx: groupTitleSx };

          return (
            <React.Fragment key={group.name}>
              <ListItemButton onClick={() => handleGroupClick(group.name)}>
                <ListItemText primary={group.name} slotProps={{ primary: groupTitleProps }} />
                {hasApplications && (isGroupOpen ? <ExpandLess /> : <ExpandMore />)}
              </ListItemButton>
              <Collapse in={isGroupOpen} timeout="auto" unmountOnExit>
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
            </React.Fragment>
          );
        })}
      </List>
    </Menu>
  );
}

export default ToolsMenu;
