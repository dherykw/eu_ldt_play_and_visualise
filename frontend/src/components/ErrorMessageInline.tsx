// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Box, IconButton, Typography, Tooltip } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { MapError } from './Maps/maps.interfaces';

interface ErrorMessageInlineProps {
  readonly errors: MapError[];
  readonly displayMessage: string;
}

function ErrorMessageInline({
  errors,
  displayMessage,
}: ErrorMessageInlineProps): React.ReactElement | null {
  if (!errors || errors.length === 0) {
    return null;
  }

  const errorMessage = errors[0].error.message;

  return (
    <Box
      sx={{
        marginLeft: 2,
        color: 'error.main',
        display: 'flex',
        alignItems: 'center',
      }}
      data-testid="error-message-inline"
    >
      <Typography variant="caption" display="block">
        {displayMessage}
      </Typography>
      <Tooltip title={errorMessage}>
        <IconButton size="small">
          <InfoOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}

export default ErrorMessageInline;
