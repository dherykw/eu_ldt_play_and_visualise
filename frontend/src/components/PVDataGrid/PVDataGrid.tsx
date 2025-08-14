import Box from '@mui/material/Box';
import { DataGrid, GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import './PVDataGrid.scss';

interface GenericDataGridProps<T extends GridValidRowModel> {
  readonly rows: T[];
  readonly columns: GridColDef<T>[];
  readonly pageSize?: number;
  readonly checkboxSelection?: boolean;
  readonly disableRowSelectionOnClick?: boolean;
  readonly testId?: string;
}

const DEFAULT_PAGE_SIZE = 10;

export default function GenericDataGrid<T extends GridValidRowModel>(
  props: GenericDataGridProps<T>,
) {
  const { rows, columns, pageSize, checkboxSelection, disableRowSelectionOnClick, testId } = props;

  return (
    <Box sx={{ height: 500, width: '100%' }}>
      <DataGrid
        className="data-grid-table"
        rows={rows}
        columns={columns}
        initialState={{
          pagination: {
            paginationModel: {
              pageSize: pageSize ?? DEFAULT_PAGE_SIZE,
            },
          },
        }}
        pageSizeOptions={[pageSize ?? DEFAULT_PAGE_SIZE]}
        checkboxSelection={checkboxSelection ?? false}
        disableRowSelectionOnClick={disableRowSelectionOnClick ?? true}
        disableColumnResize
        data-testid={testId}
      />
    </Box>
  );
}

GenericDataGrid.defaultProps = {
  pageSize: DEFAULT_PAGE_SIZE,
  checkboxSelection: false,
  disableRowSelectionOnClick: true,
  testId: 'data-grid',
};
