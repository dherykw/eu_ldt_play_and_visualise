import VisibilityIcon from '@mui/icons-material/Visibility';
import IconButton from '@mui/material/IconButton';
import { GridColDef } from '@mui/x-data-grid';
import { useTranslation } from 'react-i18next';
import { useCallback } from 'react';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import PVActionsMenu, { createDefaultPVActions } from '../../components/PVDataGrid/PVActionsMenu';
import { DataLayerModel } from '../../models/dataLayers.model';
import { ListActions } from '../../crud/CrudView';

interface DataLayersListProps {
  readonly data: DataLayerModel[];
  readonly actions: ListActions<DataLayerModel>;
  readonly checkboxSelection: boolean;
}

function DataLayersList({ data, actions, checkboxSelection }: DataLayersListProps) {
  const { t } = useTranslation();

  const getActions = useCallback(
    (record: DataLayerModel) => {
      const editAction = () => actions?.onEdit?.(record);
      const removeAction = () => actions?.onRemove?.(record);
      return createDefaultPVActions(t, editAction, removeAction);
    },
    [t, actions],
  );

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
      renderCell: (params) => t(`domains.dataLayers.dataLayerTypes.${params?.value}`),
    },
    {
      field: 'dataSource',
      headerName: t('domains.dataLayers.fields.dataSource'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => params?.row?.dataSource?.name,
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
          <PVActionsMenu<DataLayerModel> record={params.row} actions={getActions(params.row)} />
        </>
      ),
    },
  ];

  return (
    <GenericDataGrid
      rows={data}
      columns={columns}
      checkboxSelection={checkboxSelection}
      disableRowSelectionOnClick
      testId="data-list"
    />
  );
}
export default DataLayersList;
