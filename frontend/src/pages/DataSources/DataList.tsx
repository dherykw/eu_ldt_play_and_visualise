import MoreVertIcon from '@mui/icons-material/MoreVert';
import VisibilityIcon from '@mui/icons-material/Visibility';
import IconButton from '@mui/material/IconButton';
import { GridColDef } from '@mui/x-data-grid';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { DataSourceModel } from '../../models/datasources.model';

interface DataListProps {
  data: DataSourceModel[] | undefined;
}

function DataList({ data }: DataListProps) {
  console.log('DataList rendered with data:', data);

  const columns: GridColDef<DataSourceModel>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      sortable: true,
    },
    {
      field: 'actions',
      headerName: '',
      flex: 0.4,
      sortable: false,
      filterable: false,
      cellClassName: 'alignRight',
      renderCell: (params) => (
        <>
          <IconButton aria-label="view">
            <VisibilityIcon />
          </IconButton>
          <IconButton aria-label="more">
            <MoreVertIcon />
          </IconButton>
        </>
      ),
    },
  ];

  return (
    <GenericDataGrid
      rows={data || []}
      columns={columns}
      pageSize={5}
      checkboxSelection={true}
      disableRowSelectionOnClick={true}
      data-testid="data-list"
    />
  );
}

export default DataList;
