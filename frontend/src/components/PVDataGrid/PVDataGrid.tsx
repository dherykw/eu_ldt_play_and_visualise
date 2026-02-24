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
import TablePagination from '@mui/material/TablePagination';
import { DataGrid, GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import getComponentStyles from '../../theme/getComponentStyles';

export interface PVDataGridProps {
  variants: {
    scope?: 'crud' | 'mapDetails';
  };
}
interface GenericDataGridProps<T extends GridValidRowModel> {
  readonly rows: T[];
  readonly columns: GridColDef<T>[];
  readonly pageSize?: number;
  readonly checkboxSelection?: boolean;
  readonly disableRowSelectionOnClick?: boolean;
  readonly testId?: string;
  readonly height?: number;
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

const SortedAscendingIcon = () => <UnfoldMoreIcon fontSize="small" />;
const SortedDescendingIcon = () => <UnfoldMoreIcon fontSize="small" />;

export default function GenericDataGrid<T extends GridValidRowModel>(
  props: GenericDataGridProps<T>,
) {
  const {
    rows,
    columns,
    pageSize,
    checkboxSelection,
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

  const tablePaginationStyles = getComponentStyles(theme, 'TablePagination', {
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
    const newSize = parseInt(event.target.value, 10);
    if (serverPagination && onPageSizeChange) {
      onPageSizeChange(newSize);
    } else {
      setClientRowsPerPage(newSize);
      setClientPage(0);
    }
  };

  return (
    <Box sx={{ height, width: '100%' }}>
      <DataGrid
        sx={dataGridStyles}
        className="data-grid-table"
        rows={displayRows}
        columns={columns}
        rowHeight={48}
        columnHeaderHeight={48}
        scrollbarSize={0}
        paginationModel={{
          page: 0,
          pageSize: activeRowsPerPage,
        }}
        pageSizeOptions={[activeRowsPerPage]}
        localeText={{ noRowsLabel: t('common.noRows') }}
        checkboxSelection={checkboxSelection ?? false}
        disableRowSelectionOnClick={disableRowSelectionOnClick ?? true}
        disableColumnResize
        data-testid={testId}
        hideFooter
        getRowId={getRowId}
        slots={{
          columnSortedAscendingIcon: SortedAscendingIcon,
          columnSortedDescendingIcon: SortedDescendingIcon,
        }}
      />
      {!hidePagination && (
        <TablePagination
          sx={tablePaginationStyles}
          component="div"
          count={count}
          page={activePage}
          onPageChange={handlePageChange}
          rowsPerPage={activeRowsPerPage}
          onRowsPerPageChange={handlePageSizeChange}
          rowsPerPageOptions={variants.scope === 'mapDetails' ? [] : rowsPerPageOptions}
          labelRowsPerPage={variants.scope === 'mapDetails' ? '' : t('common.rowsPerPage')}
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} ${t('common.of')} ${count}`}
        />
      )}
    </Box>
  );
}

GenericDataGrid.defaultProps = {
  pageSize: DEFAULT_PAGE_SIZE,
  checkboxSelection: false,
  disableRowSelectionOnClick: true,
  testId: 'data-grid',
  height: 0,
  hidePagination: false,
};
