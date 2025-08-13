import VisibilityIcon from '@mui/icons-material/Visibility';
import IconButton from '@mui/material/IconButton';
import { GridColDef } from '@mui/x-data-grid';
import { useTranslation } from 'react-i18next';
import { useCallback } from 'react';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import PVActionsMenu, { createDefaultPVActions } from '../../components/PVDataGrid/PVActionsMenu';
import { MapsModel } from '../../models/maps.model';
import { ListActions } from '../../crud/CrudView';

interface MapsListProps {
  readonly data: MapsModel[];
  readonly actions?: ListActions<MapsModel>;
  readonly checkboxSelection: boolean;
}

function MapsList({ data, actions, checkboxSelection }: MapsListProps) {
  const { t } = useTranslation();

  const getActions = useCallback(
    (record: MapsModel) => {
      const editAction = () => actions?.onEdit?.(record);
      const removeAction = () => actions?.onRemove?.(record);
      return createDefaultPVActions(t, editAction, removeAction);
    },
    [t, actions],
  );

  const columns: GridColDef<MapsModel>[] = [
    {
      field: 'name',
      headerName: t('domains.maps.fields.name'),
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
          <PVActionsMenu<MapsModel> record={params.row} actions={getActions(params.row)} />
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

MapsList.defaultProps = {
  actions: undefined,
};

export default MapsList;
