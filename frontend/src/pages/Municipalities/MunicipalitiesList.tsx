import VisibilityIcon from '@mui/icons-material/Visibility';
import IconButton from '@mui/material/IconButton';
import { GridColDef } from '@mui/x-data-grid';
import { useTranslation } from 'react-i18next';
import { useCallback } from 'react';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import PVActionsMenu, { createDefaultPVActions } from '../../components/PVDataGrid/PVActionsMenu';
import { MunicipalitiesModel } from '../../models/municipalities.model';

interface MunicipalitiesListProps {
  data: MunicipalitiesModel[];
  onEdit: (record: MunicipalitiesModel) => void;
  onRemove: (record: MunicipalitiesModel) => void;
  checkboxSelection: boolean;
}

function MunicipalitiesList({
  data,
  onEdit,
  onRemove,
  checkboxSelection,
}: MunicipalitiesListProps) {
  const { t } = useTranslation();

  const getActions = useCallback(
    (record: MunicipalitiesModel) => {
      const editAction = () => onEdit(record);
      const removeAction = () => onRemove(record);
      return createDefaultPVActions(t, editAction, removeAction);
    },
    [t, onEdit, onRemove],
  );

  const columns: GridColDef<MunicipalitiesModel>[] = [
    {
      field: 'name',
      headerName: t('domains.municipalities.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
    },
    {
      field: 'region',
      headerName: t('domains.municipalities.fields.region'),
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
          <PVActionsMenu<MunicipalitiesModel>
            record={params.row}
            actions={getActions(params.row)}
          />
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
export default MunicipalitiesList;
