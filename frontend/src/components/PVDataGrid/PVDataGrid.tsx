// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore';
import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import { DataGrid, GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import getComponentStyles from '../../theme/getComponentStyles';
import PVPagination from '../PVPagination/PVPagination';

export interface PVDataGridProps {
  variants: {
    scope?: 'crud' | 'mapDetails';
  };
}
interface GenericDataGridProps<T extends GridValidRowModel> {
  readonly rows: T[];
  readonly columns: GridColDef<T>[];
  readonly pageSize?: number;
  readonly disableRowSelectionOnClick?: boolean;
  readonly testId?: string;
  readonly height?: number | string;
  readonly variants: PVDataGridProps['variants'];
  readonly hidePagination?: boolean;
  readonly getRowId?: (row: T) => string | number;

  readonly serverPagination?: boolean;
  readonly totalRows?: number;
  readonly currentPage?: number;
  readonly currentPageSize?: number;
  readonly onPageChange?: (page: number) => void;
  readonly onPageSizeChange?: (pageSize: number) => void;
}

const DEFAULT_PAGE_SIZE = 10;
const ROW_HEIGHT = 48;
const HEADER_HEIGHT = 48;
const CRUD_VIEWPORT_OFFSET = 448;

const SortIcon = () => <UnfoldMoreIcon fontSize="small" />;

function getCrudAutoHeight(rowCount: number): string {
  const contentHeight = rowCount * ROW_HEIGHT + HEADER_HEIGHT + 2;
  return `min(${contentHeight}px, calc(100vh - ${CRUD_VIEWPORT_OFFSET}px))`;
}

export default function GenericDataGrid<T extends GridValidRowModel>(
  props: GenericDataGridProps<T>,
) {
  const {
    rows,
    columns,
    pageSize,
    disableRowSelectionOnClick,
    testId,
    height,
    variants,
    hidePagination,
    getRowId,
    serverPagination = false,
    totalRows,
    currentPage = 0,
    currentPageSize,
    onPageChange,
    onPageSizeChange,
  } = props;

  const [clientPage, setClientPage] = useState(0);
  const [clientRowsPerPage, setClientRowsPerPage] = useState(pageSize ?? DEFAULT_PAGE_SIZE);

  const activePage = serverPagination ? currentPage : clientPage;
  const activeRowsPerPage = serverPagination
    ? (currentPageSize ?? DEFAULT_PAGE_SIZE)
    : clientRowsPerPage;

  const showPagination = Boolean(hidePagination) === false;
  const clientSidePagination = Boolean(serverPagination) === false;
  let displayRows = rows;
  if (showPagination && clientSidePagination) {
    displayRows = rows.slice(activePage * activeRowsPerPage, (activePage + 1) * activeRowsPerPage);
  }
  const count = serverPagination ? (totalRows ?? 0) : rows.length;

  const rowsPerPageOptions = [5, 10, 20, 50];
  const { t } = useTranslation();
  const theme = useTheme();

  const dataGridStyles = getComponentStyles(theme, 'DataGrid', {
    ...variants,
  });

  const handlePageChange = (_event: unknown, newPage: number) => {
    if (serverPagination && onPageChange) {
      onPageChange(newPage);
    } else {
      setClientPage(newPage);
    }
  };

  const handlePageSizeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newSize = Number.parseInt(event.target.value, 10);
    if (serverPagination && onPageSizeChange) {
      onPageSizeChange(newSize);
    } else {
      setClientRowsPerPage(newSize);
      setClientPage(0);
    }
  };

  const resolvedHeight =
    height ?? (variants.scope === 'crud' ? getCrudAutoHeight(displayRows.length) : undefined);

  return (
    <Box sx={{ height: resolvedHeight, width: '100%' }}>
      <DataGrid
        sx={{
          ...dataGridStyles,
          '& .MuiDataGrid-scrollbar--vertical': {
            '&::-webkit-scrollbar': {
              width: '7px',
            },
            '&::-webkit-scrollbar-track': {
              background: '#f1f1f1',
              borderRadius: '6px',
            },
            '&::-webkit-scrollbar-thumb': {
              background: '#c1c1c1',
              borderRadius: '6px',
              '&:hover': {
                background: '#a8a8a8',
              },
            },
          },
          '& .MuiDataGrid-scrollbarFiller': {
            backgroundColor: `${theme.palette.grey[50]} !important`,
            borderTop: 'none !important',
          },
        }}
        className="data-grid-table"
        rows={displayRows}
        columns={columns}
        rowHeight={48}
        columnHeaderHeight={48}
        paginationModel={{
          page: 0,
          pageSize: activeRowsPerPage,
        }}
        pageSizeOptions={[activeRowsPerPage]}
        localeText={{ noRowsLabel: t('common.noRows') }}
        disableRowSelectionOnClick={disableRowSelectionOnClick ?? true}
        disableColumnResize
        data-testid={testId}
        hideFooter
        getRowId={getRowId}
        slots={{
          columnSortedAscendingIcon: SortIcon,
          columnSortedDescendingIcon: SortIcon,
        }}
      />
      {!hidePagination && (
        <PVPagination
          count={count}
          page={activePage}
          rowsPerPage={activeRowsPerPage}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handlePageSizeChange}
          rowsPerPageOptions={variants.scope === 'mapDetails' ? [] : rowsPerPageOptions}
          hideRowsPerPage={variants.scope === 'mapDetails'}
          variants={variants}
        />
      )}
    </Box>
  );
}

GenericDataGrid.defaultProps = {
  pageSize: DEFAULT_PAGE_SIZE,
  disableRowSelectionOnClick: true,
  testId: 'data-grid',
  height: 0,
  hidePagination: false,
};
