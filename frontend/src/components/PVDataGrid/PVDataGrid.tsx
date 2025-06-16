import Box from '@mui/material/Box';
import { DataGrid, GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import './PVDataGrid.scss';

interface GenericDataGridProps<T extends GridValidRowModel> {
  rows: T[];
  columns: GridColDef<T>[];
  pageSize?: number;
  checkboxSelection?: boolean;
  disableRowSelectionOnClick?: boolean;
}

export default function GenericDataGrid<T extends GridValidRowModel>(
  props: GenericDataGridProps<T>,
) {
  const {
    rows,
    columns,
    pageSize = 5,
    checkboxSelection = false,
    disableRowSelectionOnClick = true,
  } = props;

  return (
    <Box sx={{ height: 400, width: '100%' }}>
      <DataGrid
        className="data-grid-table"
        rows={rows}
        columns={columns}
        initialState={{
          pagination: {
            paginationModel: {
              pageSize,
            },
          },
        }}
        pageSizeOptions={[pageSize]}
        checkboxSelection={checkboxSelection}
        disableRowSelectionOnClick={disableRowSelectionOnClick}
        disableColumnResize
      />
    </Box>
  );
}

GenericDataGrid.defaultProps = {
  pageSize: 5,
  checkboxSelection: false,
  disableRowSelectionOnClick: true,
};
