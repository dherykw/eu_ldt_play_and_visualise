import VisibilityIcon from '@mui/icons-material/Visibility';
import IconButton from '@mui/material/IconButton';
import { GridColDef } from '@mui/x-data-grid';
import { useTranslation } from 'react-i18next';
import { useCallback } from 'react';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import PVActionsMenu, { createDefaultPVActions } from '../../components/PVDataGrid/PVActionsMenu';
import { DataSourceModel } from '../../models/datasources.model';
import { ListActions } from '../../crud/CrudView';

interface DataSourceListProps {
  readonly data: DataSourceModel[];
  readonly actions: ListActions<DataSourceModel>;
}

function DataSourceList({ data, actions }: DataSourceListProps) {
  const { t } = useTranslation();

  const getActions = useCallback(
    (record: DataSourceModel) => {
      const editAction = () => actions?.onEdit?.(record);
      const removeAction = () => actions?.onRemove?.(record);
      return createDefaultPVActions(t, editAction, removeAction);
    },
    [t, actions],
  );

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
          <PVActionsMenu<DataSourceModel> record={params.row} actions={getActions(params.row)} />
        </>
      ),
    },
  ];

  return (
    <GenericDataGrid
      rows={data}
      columns={columns}
      checkboxSelection
      disableRowSelectionOnClick
      data-testid="data-list"
    />
  );
}

export default DataSourceList;
