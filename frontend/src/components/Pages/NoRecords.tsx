// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import React from 'react';
import PVButton from '../PVButton/PVButton';

interface NoRecordsProps {
  readonly icon?: React.ReactNode | null;
  readonly title: string;
  readonly description?: string;
  readonly actionText?: string;
  readonly onActionClick?: () => void;
  readonly minHeight?: string | number;
}

function NoRecords({
  icon,
  title,
  description,
  actionText,
  onActionClick,
  minHeight,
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
      {icon}

      <Typography variant="h6" component="p" data-testid="no-records-title" sx={{ mb: 1 }}>
        {title}
      </Typography>

      {description && description.length > 0 && (
        <Typography
          variant="body1"
          color="text.secondary"
          data-testid="no-records-description"
          sx={{ mb: actionText && actionText.length > 0 && onActionClick ? 3 : 0 }}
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

NoRecords.defaultProps = {
  icon: (
    <InfoOutlinedIcon
      sx={{
        fontSize: '2.5rem',
        mb: 2,
        color: 'action.active',
      }}
    />
  ),
  description: '',
  actionText: '',
  onActionClick: () => {},
  minHeight: '400px',
};

export default NoRecords;
