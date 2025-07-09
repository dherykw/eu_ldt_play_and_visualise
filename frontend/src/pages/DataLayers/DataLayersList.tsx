import VisibilityIcon from '@mui/icons-material/Visibility';
import IconButton from '@mui/material/IconButton';
import { GridColDef } from '@mui/x-data-grid';
import { useTranslation } from 'react-i18next';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import PVActionsMenu from '../../components/PVDataGrid/PVActionsMenu';
import { DataLayerModel } from '../../models/dataLayers.model';

interface DataLayersListProps {
  data: DataLayerModel[];
  onEdit: (record: DataLayerModel) => void;
  onRemove: (record: DataLayerModel) => void;
  checkboxSelection: boolean;
}

function DataLayersList({ data, onEdit, onRemove, checkboxSelection }: DataLayersListProps) {
  const { t } = useTranslation();
  const columns: GridColDef<DataLayerModel>[] = [
    {
      field: 'name',
      headerName: t('domains.dataLayers.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
    },
    {
      field: 'type',
      headerName: t('domains.dataLayers.fields.type'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => t(`domains.dataLayers.dataLayerTypes.${params.value}`),
    },
    {
      field: 'dataSource',
      headerName: t('domains.dataLayers.fields.dataSource'),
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
          <PVActionsMenu<DataLayerModel> record={params.row} onEdit={onEdit} onRemove={onRemove} />
        </>
      ),
    },
  ];

  return (
    <GenericDataGrid
      rows={data}
      columns={columns}
      pageSize={5}
      checkboxSelection={checkboxSelection}
      disableRowSelectionOnClick
      testId="data-list"
    />
  );
}
export default DataLayersList;
