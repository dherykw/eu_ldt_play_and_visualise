// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined';
import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import PVDialog, { ButtonConfig } from '../PVDialog/PVDialog';

interface PVConfirmDeleteProps {
  readonly open: boolean;
  readonly title: string;
  readonly content: string | ReactNode;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  readonly expanded?: boolean;
}

const PVConfirmDelete = function PVConfirmDelete({
  open,
  title,
  content,
  onCancel,
  onConfirm,
  expanded = false,
}: PVConfirmDeleteProps) {
  const { t } = useTranslation();

  const buttons: ButtonConfig[] = [
    {
      text: t('common.cancel'),
      onClick: onCancel,
      variants: { type: 'secondary', scope: 'dialog' },
    },
    {
      text: t('delete.buttons.confirm'),
      onClick: onConfirm,
      variants: { type: 'primary', scope: 'dialog' },
    },
  ];
  return (
    <PVDialog
      open={open}
      title={title}
      content={content}
      buttons={buttons}
      dialogIcon={<ErrorOutlinedIcon sx={{ color: '#D32F2F' }} />}
      variants={{ scope: expanded ? 'confirmExpanded' : 'confirm' }}
      onClose={onCancel}
    />
  );
};

export default PVConfirmDelete;
