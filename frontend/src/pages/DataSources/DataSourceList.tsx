import VisibilityIcon from '@mui/icons-material/Visibility';
import IconButton from '@mui/material/IconButton';
import { GridColDef } from '@mui/x-data-grid';
import { useTranslation } from 'react-i18next';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import PVActionsMenu from '../../components/PVDataGrid/PVActionsMenu';
import { DataSourceModel } from '../../models/datasources.model';

interface DataSourceListProps {
  data: DataSourceModel[];
  onEdit: (record: DataSourceModel) => void;
  onRemove: (record: DataSourceModel) => void;
}

function DataSourceList({ data, onEdit, onRemove }: DataSourceListProps) {
  const { t } = useTranslation();
  const columns: GridColDef<DataSourceModel>[] = [
    {
      field: 'name',
      headerName: t('domains.dataSources.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
    },
    {
      field: 'actions',
      renderHeader: () => null,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: (params) => (
        <>
          <IconButton aria-label="view">
            <VisibilityIcon />
          </IconButton>
          <PVActionsMenu<DataSourceModel> record={params.row} onEdit={onEdit} onRemove={onRemove} />
        </>
      ),
    },
  ];

  return (
    <GenericDataGrid
      rows={data}
      columns={columns}
      pageSize={5}
      checkboxSelection
      disableRowSelectionOnClick
      data-testid="data-list"
    />
  );
}

export default DataSourceList;
