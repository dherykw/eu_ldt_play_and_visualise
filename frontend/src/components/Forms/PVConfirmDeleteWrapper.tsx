// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box, Typography, useTheme } from '@mui/material';
import React, { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DependencyResponse } from '../../types/dependencies.types';
import { formatCamelCaseToTitleCaseSingular } from '../../utils/formatString';
import PVCollapsibleTableWrapper from '../PVCollapsibleTable/PVCollapsibleTableWrapper';
import PVConfirmDelete from './PVConfirmDelete';

interface PVConfirmDeleteWrapperProps {
  readonly open: boolean;
  readonly title: string;
  readonly content: string | ReactNode;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  readonly dependencies?: DependencyResponse | null;
  readonly domain: string;
  readonly 'data-testid'?: string;
}

const PVConfirmDeleteWrapper = function PVConfirmDeleteWrapper({
  open,
  title,
  content,
  onCancel,
  onConfirm,
  dependencies,
  domain,
  'data-testid': testId,
}: PVConfirmDeleteWrapperProps): React.ReactElement {
  const { t } = useTranslation();
  const theme = useTheme();

  const hasDepencies = !!(dependencies && Object.keys(dependencies).length > 0);

  const resolvedContent = hasDepencies ? (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography sx={theme.typography.bodyMedium}>
        {t('delete.dependenciesTable.information', {
          entityType: formatCamelCaseToTitleCaseSingular(domain || ''),
        })}
      </Typography>
      <PVCollapsibleTableWrapper dependencies={dependencies} />
    </Box>
  ) : (
    content
  );

  return (
    <PVConfirmDelete
      open={open}
      title={title}
      content={resolvedContent}
      onCancel={onCancel}
      onConfirm={onConfirm}
      data-testid={testId}
      expanded={hasDepencies}
    />
  );
};

export default PVConfirmDeleteWrapper;
