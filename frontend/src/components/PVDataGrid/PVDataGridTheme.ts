// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Theme } from '@mui/material/styles';

export default function PVDataGridTheme(theme: Theme) {
  return {
    DataGrid: {
      base: {
        '& .MuiDataGrid-columnHeader': {
          backgroundColor: theme.palette.grey[50],
          display: 'flex !important',
          alignItems: 'center !important',
          height: '48px !important',
        },
        '& .MuiDataGrid-columnSeparator': {
          display: 'none !important',
        },
        '& .MuiDataGrid-columnHeaderTitle': {
          ...theme.typography.bodyMediumBold,
        },
        '& .MuiDataGrid-cell': {
          ...theme.typography.bodyMedium,
          display: 'flex !important',
          alignItems: 'center !important',
          height: '48px !important',
        },
        '& .MuiDataGrid-row': {
          height: '48px !important',
        },
        '& .MuiDataGrid-sortButton:hover': {
          backgroundColor: '#0000000a !important',
        },
      },
      variants: {
        crud: {},
        mapDetails: {},
      },
      modifiers: {},
    },
    TablePagination: {
      base: {
        paddingLeft: '0px !important',
        '& .MuiTablePagination-selectLabel': {
          ...theme.typography.labelMedium,
          color: '#596065',
        },
        '& .MuiTablePagination-displayedRows, & .MuiTablePagination-select': {
          ...theme.typography.labelMedium,
          color: '#0B0F10',
        },
        '& .MuiToolbar-root, & .MuiTablePagination-toolbar': {
          paddingLeft: '0px !important',
          paddingRight: '0px !important',
        },
      },
      variants: {
        crud: {},
        mapDetails: {},
      },
      modifiers: {},
    },
  };
}
