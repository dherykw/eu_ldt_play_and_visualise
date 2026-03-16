// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Box, Typography } from '@mui/material';
import { keyframes } from '@mui/system';
import React from 'react';

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

interface LoadingSpinnerProps {
  readonly visible: boolean;
  readonly message?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ visible, message }) => {
  if (!visible) return null;

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        animation: `${fadeIn} 0.2s ease-in`,
      }}
    >
      <Box
        sx={{
          width: '50px',
          height: '50px',
          border: '4px solid rgba(255, 255, 255, 0.3)',
          borderTop: '4px solid #fff',
          borderRadius: '50%',
          animation: `${spin} 0.8s linear infinite`,
        }}
      />
      <Typography
        sx={{
          position: 'absolute',
          bottom: '50px',
          color: '#fff',
          fontSize: '14px',
          fontWeight: 500,
          margin: 0,
          textAlign: 'center',
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif",
        }}
      >
        {message}
      </Typography>
    </Box>
  );
};

export default LoadingSpinner;
