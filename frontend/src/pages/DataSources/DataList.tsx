import VisibilityIcon from '@mui/icons-material/Visibility';
import IconButton from '@mui/material/IconButton';
import { GridColDef } from '@mui/x-data-grid';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import PVActionsMenu from '../../components/PVDataGrid/PVActionsMenu';
import { DataSourceModel } from '../../models/datasources.model';

interface DataListProps {
  data: DataSourceModel[] | undefined;
  onEdit?: (record: DataSourceModel) => void;
}

function DataList({ data, onEdit }: DataListProps) {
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
      disableColumnMenu: true,
      cellClassName: 'alignRight',
      renderCell: (params) => (
        <>
          <IconButton aria-label="view">
            <VisibilityIcon />
          </IconButton>
          <PVActionsMenu record={params.row} onEdit={onEdit} />
        </>
      ),
    },
  ];

  return (
    <GenericDataGrid
      rows={data || []}
      columns={columns}
      pageSize={5}
      checkboxSelection
      disableRowSelectionOnClick
      data-testid="data-list"
    />
  );
}

DataList.defaultProps = {
  onEdit: undefined,
};

export default DataList;
