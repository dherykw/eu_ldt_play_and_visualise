// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { IconButton, Menu, MenuItem, Box } from '@mui/material';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PVButton from '../PVButton/PVButton';

interface FormViewButtonsProps {
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onExport?: () => Promise<void>;
  readonly isExporting?: boolean;
}

function FormViewButtons({
  onEdit,
  onDelete,
  onExport,
  isExporting = false,
}: FormViewButtonsProps): React.ReactElement {
  const { t } = useTranslation();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleEdit = () => {
    onEdit();
    handleClose();
  };

  const handleDelete = () => {
    onDelete();
    handleClose();
  };

  return (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
      <IconButton
        aria-label="more"
        id="view-actions-button"
        aria-controls={open ? 'view-actions-menu' : undefined}
        aria-expanded={open ? 'true' : undefined}
        aria-haspopup="true"
        onClick={handleClick}
      >
        <MoreVertIcon />
      </IconButton>
      {onExport && (
        <PVButton
          variants={{ type: 'primary', scope: 'crud' }}
          onClick={onExport}
          aria-label={t('common.export')}
          modifiers={{ disabled: isExporting }}
        >
          <FileUploadOutlinedIcon />
          {isExporting ? t('domains.maps.export.exporting') : t('common.export')}
        </PVButton>
      )}
      <Menu
        id="view-actions-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        slotProps={{
          list: {
            'aria-labelledby': 'view-actions-button',
          },
        }}
      >
        <MenuItem onClick={handleEdit}>
          <EditOutlinedIcon sx={{ mr: 1 }} />
          {t('common.edit')}
        </MenuItem>
        <MenuItem onClick={handleDelete}>
          <DeleteOutlinedIcon sx={{ mr: 1 }} />
          {t('common.remove')}
        </MenuItem>
      </Menu>
    </Box>
  );
}

export default FormViewButtons;
