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
  readonly height?: number;
}

const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_HEIGHT = 500;

export default function GenericDataGrid<T extends GridValidRowModel>(
  props: GenericDataGridProps<T>,
) {
  // eslint-disable-next-line max-len, prettier/prettier
  const { rows, columns, pageSize, checkboxSelection, disableRowSelectionOnClick, testId, height } = props;

  return (
    <Box sx={{ height: height ?? DEFAULT_HEIGHT, width: '100%' }}>
      <DataGrid
        className="data-grid-table"
        rows={rows}
        columns={columns}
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
  height: DEFAULT_HEIGHT,
};
