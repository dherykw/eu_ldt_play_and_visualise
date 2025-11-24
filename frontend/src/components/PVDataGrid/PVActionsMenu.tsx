// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { SvgIconComponent } from '@mui/icons-material';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import { IconButton, Menu, MenuItem } from '@mui/material';
import { TFunction } from 'i18next';
import React, { useState } from 'react';

interface BaseModel {
  id: string | number;
}

export interface PVActionsMenuItem<T extends BaseModel> {
  label: string;
  icon: SvgIconComponent;
  onClick: (record: T) => void;
}

interface PVActionsMenuProps<T extends BaseModel> {
  readonly record: T;
  readonly actions: PVActionsMenuItem<T>[];
}

function PVActionsMenu<T extends BaseModel>({ record, actions }: PVActionsMenuProps<T>) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  if (actions.length === 0) {
    return null;
  }

  return (
    <>
      <IconButton
        aria-label="more"
        id={`long-button-${record.id}`}
        aria-controls={open ? `long-menu-${record.id}` : undefined}
        aria-expanded={open ? 'true' : undefined}
        aria-haspopup="true"
        onClick={handleClick}
      >
        <MoreVertIcon />
      </IconButton>
      <Menu
        id={`long-menu-${record.id}`}
        slotProps={{
          list: {
            'aria-labelledby': `long-button-${record.id}`,
          },
          paper: {
            style: {
              maxHeight: 48 * 4.5,
              width: '20ch',
            },
          },
        }}
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
      >
        {actions.map((action) => (
          <MenuItem
            key={`${action.label}-${record.id}`}
            onClick={() => {
              action.onClick(record);
              handleClose();
            }}
          >
            <action.icon sx={{ mr: 1 }} />
            {action.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export function createDefaultPVActions<T extends BaseModel>(
  t: TFunction,
  onEdit?: (record: T) => void,
  onRemove?: (record: T) => void,
  onReports?: (record: T) => void,
): PVActionsMenuItem<T>[] {
  const actions: PVActionsMenuItem<T>[] = [];

  if (onEdit) {
    actions.push({
      label: t('common.edit', 'Edit'),
      icon: EditOutlinedIcon,
      onClick: onEdit,
    });
  }
  if (onReports) {
    actions.push({
      label: t('common.reports', 'Reports'),
      icon: AssignmentOutlinedIcon,
      onClick: onReports,
    });
  }
  if (onRemove) {
    actions.push({
      label: t('common.remove', 'Remove'),
      icon: DeleteOutlinedIcon,
      onClick: onRemove,
    });
  }
  return actions;
}

export default PVActionsMenu;
