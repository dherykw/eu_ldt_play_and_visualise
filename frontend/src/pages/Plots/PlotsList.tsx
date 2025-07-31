import VisibilityIcon from '@mui/icons-material/Visibility';
import IconButton from '@mui/material/IconButton';
import { GridColDef } from '@mui/x-data-grid';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import PVActionsMenu, { createDefaultPVActions } from '../../components/PVDataGrid/PVActionsMenu';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { PlotsModel } from '../../models/plots.model';

interface PlotsListProps {
  data: PlotsModel[];
  onEdit: (record: PlotsModel) => void;
  onRemove: (record: PlotsModel) => void;
  checkboxSelection: boolean;
}

function PlotsList({ data, onEdit, onRemove, checkboxSelection }: PlotsListProps) {
  const { t } = useTranslation();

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
        <>
          <IconButton aria-label="view">
            <VisibilityIcon />
          </IconButton>
          <PVActionsMenu<PlotsModel> record={params.row} actions={getActions(params.row)} />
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
export default PlotsList;
