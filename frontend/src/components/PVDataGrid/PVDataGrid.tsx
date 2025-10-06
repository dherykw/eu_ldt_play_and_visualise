import Box from '@mui/material/Box';
import TablePagination from '@mui/material/TablePagination';
import { DataGrid, GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import './PVDataGrid.scss';

interface GenericDataGridProps<T extends GridValidRowModel> {
  readonly rows: T[];
  readonly columns: GridColDef<T>[];
  readonly pageSize?: number;
  readonly checkboxSelection?: boolean;
  readonly disableRowSelectionOnClick?: boolean;
  readonly testId?: string;
  readonly height?: number;
  readonly hideLargePagination?: boolean;
}

const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_HEIGHT = 500;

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
    hideLargePagination,
  } = props;

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(pageSize ?? DEFAULT_PAGE_SIZE);
  const paginatedRows = rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const rowsPerPageOptions = [5, 10, 20, 50];
  const { t } = useTranslation();

  return (
    <Box sx={{ height, width: '100%', minHeight: '300px' }}>
      <DataGrid
        className="data-grid-table"
        rows={paginatedRows}
        columns={columns}
        getRowHeight={!hideLargePagination ? () => 'auto' : undefined}
        sx={{
          borderRadius: '8px',
          border: '2px solid #E9EBEF',
          '& .MuiDataGrid-columnSeparator': {
            display: 'none',
          },
        }}
        initialState={{
          pagination: {
            paginationModel: {
              pageSize: pageSize ?? DEFAULT_PAGE_SIZE,
            },
          },
        }}
        pageSizeOptions={[pageSize ?? DEFAULT_PAGE_SIZE]}
        localeText={{ noRowsLabel: t('common.noRows') }}
        checkboxSelection={checkboxSelection ?? false}
        disableRowSelectionOnClick={disableRowSelectionOnClick ?? true}
        disableColumnResize
        data-testid={testId}
        hideFooter
      />
      <TablePagination
        component="div"
        count={rows.length}
        page={page}
        onPageChange={(_, newPage) => setPage(newPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(parseInt(e.target.value, 10));
          setPage(0);
        }}
        rowsPerPageOptions={hideLargePagination ? [] : rowsPerPageOptions}
        labelRowsPerPage={hideLargePagination ? '' : t('common.rowsPerPage')}
        labelDisplayedRows={({ from, to, count }) => `${from}–${to} ${t('common.of')} ${count}`}
        sx={{
          paddingLeft: '0px !important',
          '& .MuiTablePagination-selectLabel': {
            fontWeight: 600,
            color: '#596065',
            fontSize: '12px',
          },
          '& .MuiTablePagination-displayedRows, & .MuiTablePagination-select': {
            fontWeight: 600,
            color: '#0B0F10',
            fontSize: '12px',
          },
          '& .MuiToolbar-root, & .MuiTablePagination-toolbar': {
            paddingLeft: '0px !important',
            paddingRight: '0px !important',
          },
        }}
      />
    </Box>
  );
}

GenericDataGrid.defaultProps = {
  pageSize: DEFAULT_PAGE_SIZE,
  checkboxSelection: false,
  disableRowSelectionOnClick: true,
  testId: 'data-grid',
  height: DEFAULT_HEIGHT,
  hideLargePagination: false,
};
