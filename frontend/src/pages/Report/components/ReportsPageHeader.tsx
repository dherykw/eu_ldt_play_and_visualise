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
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined';
import { Box, IconButton, Menu, MenuItem, Typography } from '@mui/material';
import { TFunction } from 'i18next';
import React, { useState } from 'react';
import PVConfirmDelete from '../../../components/Forms/PVConfirmDelete';
import PVButton from '../../../components/PVButton/PVButton';
import PVDialog from '../../../components/PVDialog/PVDialog';
import { getReportsDeleteContent } from '../utils/reportsCrudView.utils';

interface ReportsPageHeaderProps {
  readonly title: string;
  readonly actions?: {
    onEdit?: () => void;
    onDelete?: () => void;
    onConfirmDelete?: () => void;
    onExport?: () => void | Promise<void>;
    onInstanceHistory?: () => void;
  };
  readonly t: TFunction;
  readonly isExporting?: boolean;
}

function ReportsPageHeader({
  title,
  actions,
  t,
  isExporting = false,
}: ReportsPageHeaderProps): React.ReactElement {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [isExportConfirmOpen, setIsExportConfirmOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleEdit = () => {
    handleClose();
    actions?.onEdit?.();
  };

  const handleInstanceHistory = () => {
    handleClose();
    actions?.onInstanceHistory?.();
  };

  const handleOpenDeleteConfirm = () => {
    handleClose();
    setIsDeleteConfirmOpen(true);
  };

  const handleCloseDeleteConfirm = () => {
    setIsDeleteConfirmOpen(false);
  };

  const handleConfirmDelete = () => {
    handleCloseDeleteConfirm();
    actions?.onConfirmDelete?.();
  };

  const handleOpenExportConfirm = () => {
    setIsExportConfirmOpen(true);
  };

  const handleCloseExportConfirm = () => {
    setIsExportConfirmOpen(false);
  };

  const handleConfirmExport = () => {
    handleCloseExportConfirm();
    if (actions?.onExport) {
      Promise.resolve(actions.onExport()).catch(() => {});
    }
  };

  const exportDialogContent = (
    <>
      {t('domains.reports.export_dialog_body')}
      <br />
      {t('domains.reports.export_dialog_body_detail')}
    </>
  );

  const hasActions =
    actions &&
    (actions.onEdit ?? actions.onDelete ?? actions.onExport ?? actions.onInstanceHistory);
  const hasMenuActions =
    actions && (actions.onEdit ?? actions.onDelete ?? actions.onInstanceHistory);

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: '24px',
          paddingBottom: '16px',
          paddingLeft: '24px',
          paddingRight: '24px',
          margin: '0 -24px',
        }}
      >
        <Typography variant="h5" component="h1" sx={{ fontWeight: 'bold' }}>
          {title}
        </Typography>

        {hasActions && (
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            {hasMenuActions && (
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
            )}
            {actions.onExport && (
              <PVButton
                variants={{ type: 'primary', scope: 'crud' }}
                onClick={handleOpenExportConfirm}
                aria-label={t('common.export')}
                modifiers={{ disabled: isExporting }}
              >
                <FileUploadOutlinedIcon />
                {isExporting ? t('domains.maps.export.exporting') : t('common.export')}
              </PVButton>
            )}
            {hasMenuActions && (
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
                {actions.onInstanceHistory && (
                  <MenuItem onClick={handleInstanceHistory}>
                    <RestoreOutlinedIcon sx={{ mr: 1 }} />
                    {t('domains.reports.instance_history')}
                  </MenuItem>
                )}
                {actions.onEdit && (
                  <MenuItem onClick={handleEdit}>
                    <EditOutlinedIcon sx={{ mr: 1 }} />
                    {t('common.edit')}
                  </MenuItem>
                )}
                {actions.onDelete && (
                  <MenuItem onClick={handleOpenDeleteConfirm}>
                    <DeleteOutlinedIcon sx={{ mr: 1 }} />
                    {t('common.remove')}
                  </MenuItem>
                )}
              </Menu>
            )}
          </Box>
        )}
      </Box>
      <Box sx={{ borderBottom: '1px solid rgba(102, 112, 128, 0.10)' }}></Box>

      <PVDialog
        open={isExportConfirmOpen}
        title={t('domains.reports.export_dialog_title')}
        content={exportDialogContent}
        onClose={handleCloseExportConfirm}
        buttons={[
          {
            text: t('common.cancel'),
            onClick: handleCloseExportConfirm,
            variants: { type: 'secondary', scope: 'dialog' },
          },
          {
            text: t('domains.reports.export_dialog_confirm'),
            onClick: handleConfirmExport,
            variants: { type: 'primary', scope: 'dialog' },
          },
        ]}
        variants={{ scope: 'confirm' }}
      />

      <PVConfirmDelete
        open={isDeleteConfirmOpen}
        title={t('domains.reports.delete_title')}
        content={getReportsDeleteContent(t, true)}
        onCancel={handleCloseDeleteConfirm}
        onConfirm={handleConfirmDelete}
      />
    </Box>
  );
}

export default ReportsPageHeader;
