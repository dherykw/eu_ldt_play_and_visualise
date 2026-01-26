// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box, IconButton, Typography } from '@mui/material';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import CloseIcon from '@mui/icons-material/Close';

interface AppliedFilterChipProps {
  readonly label: string;
  readonly value: string;
  readonly onRemove: () => void;
  readonly testId?: string;
}

function AppliedFilterChip({ label, value, onRemove, testId }: AppliedFilterChipProps) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        backgroundColor: '#FBE186',
        borderRadius: '8px',
        padding: '6px 8px',
        marginTop: '12px',
        marginRight: '8px',
        height: '32px',
      }}
      data-testid={testId}
    >
      <CheckOutlinedIcon sx={{ fontSize: '20px', color: '#000' }} />
      <Typography component="span" sx={{ fontSize: '14px', fontWeight: 600, color: '#000' }}>
        {label}:
      </Typography>
      <Typography component="span" sx={{ fontSize: '14px', fontWeight: 400, color: '#000' }}>
        {value}
      </Typography>
      <IconButton
        size="small"
        onClick={onRemove}
        sx={{ padding: '4px', marginLeft: '4px' }}
        data-testid={testId ? `remove-${testId}-button` : undefined}
      >
        <CloseIcon sx={{ fontSize: '18px', color: '#000' }} />
      </IconButton>
    </Box>
  );
}

export default AppliedFilterChip;
