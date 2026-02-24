// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import type { GridRenderCellParams, GridValidRowModel } from '@mui/x-data-grid';
import type { ReactElement } from 'react';

export function renderCellWithEllipsis<T extends GridValidRowModel>(
  params: GridRenderCellParams<T>,
): ReactElement {
  return (
    <Box
      sx={{
        width: '100%',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
      title={params.value as string}
    >
      {params.value as string}
    </Box>
  );
}

export function renderTextWithEllipsis(
  text: string,
  additionalSx?: Record<string, unknown>,
): ReactElement {
  return (
    <Box
      sx={{
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        flex: 1,
        ...additionalSx,
      }}
      title={text}
    >
      {text}
    </Box>
  );
}
