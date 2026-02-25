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
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: '16px',
        width: '100%',
        '& > *': {
          flexBasis: { xs: '100%', md: 'calc(50% - 8px)' },
          minWidth: { xs: '100%', md: 'calc(50% - 8px)' },
        },
      }}
    >
      {children}
    </Box>
  );
}

export default FilterPanelContent;
