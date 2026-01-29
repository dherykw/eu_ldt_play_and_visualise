// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import React from 'react';
import PVButton from '../PVButton/PVButton';

interface NoRecordsProps {
  readonly icon?: React.ReactNode | null;
  readonly title: string;
  readonly description?: string | React.ReactNode;
  readonly actionText?: string;
  readonly onActionClick?: () => void;
  readonly minHeight?: string | number;
}

function NoRecords({
  icon = (
    <ErrorOutlineOutlinedIcon
      sx={{
        fontSize: '48px',
        color: '#7F8589',
      }}
    />
  ),
  title,
  description = '',
  actionText = '',
  onActionClick,
  minHeight = '400px',
}: NoRecordsProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        p: 3,
        minHeight,
      }}
    >
      <Box sx={{ mb: '16px', display: 'flex', lineHeight: 0 }}>{icon}</Box>

      <Typography
        component="p"
        data-testid="no-records-title"
        sx={{
          fontSize: '16px',
          fontWeight: 400,
          color: '#7F8589',
          mb: 0,
        }}
      >
        {title}
      </Typography>

      {description && (
        <Typography
          component="p"
          data-testid="no-records-description"
          sx={{
            fontSize: '16px',
            fontWeight: 400,
            color: '#7F8589',
            mb: '16px',
          }}
        >
          {description}
        </Typography>
      )}

      {actionText && actionText.length > 0 && onActionClick && (
        <PVButton
          onClick={onActionClick}
          data-testid="no-records-action"
          variants={{ type: 'primary', scope: 'crud' }}
        >
          {actionText}
        </PVButton>
      )}
    </Box>
  );
}

export default NoRecords;
