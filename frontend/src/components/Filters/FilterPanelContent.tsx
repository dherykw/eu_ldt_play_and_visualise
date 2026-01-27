// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import React from 'react';

interface FilterPanelContentProps {
  readonly children: React.ReactNode;
}

function FilterPanelContent({ children }: FilterPanelContentProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        gap: '16px',
        width: '100%',
      }}
    >
      {children}
    </Box>
  );
}

export default FilterPanelContent;
