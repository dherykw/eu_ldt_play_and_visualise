import Box from '@mui/material/Box';
import { GridColDef } from '@mui/x-data-grid';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import PVActionsMenu, { createDefaultPVActions } from '../../components/PVDataGrid/PVActionsMenu';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { PlotsModel } from '../../models/plots.model';

interface PlotsListProps {
  readonly data: PlotsModel[];
  readonly onEdit: (record: PlotsModel) => void;
  readonly onRemove: (record: PlotsModel) => void;
  readonly checkboxSelection: boolean;
}

function PlotsList({ data, onEdit, onRemove, checkboxSelection }: PlotsListProps) {
  const { t } = useTranslation();

  console.log('PlotsList render with data:', data);

  const getActions = useCallback(
    (record: PlotsModel) => {
      const editAction = () => onEdit(record);
      const removeAction = () => onRemove(record);
      return createDefaultPVActions(t, editAction, removeAction);
    },
    [t, onEdit, onRemove],
  );

  const columns: GridColDef<PlotsModel>[] = [
    {
      field: 'name',
      headerName: t('domains.plots.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
    },
    {
      field: 'region',
      headerName: t('domains.plots.fields.region'),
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
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
          <PVActionsMenu<PlotsModel> record={params.row} actions={getActions(params.row)} />
        </Box>
      ),
    },
  ];

  return (
    <GenericDataGrid
      variants={{ scope: 'crud' }}
      rows={data}
      columns={columns}
      checkboxSelection={checkboxSelection}
      disableRowSelectionOnClick
      testId="data-list"
    />
  );
}
export default PlotsList;
