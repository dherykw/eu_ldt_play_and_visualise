// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import Box from '@mui/material/Box';
import { GridColDef } from '@mui/x-data-grid';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import PVActionsMenu, {
  createDefaultPVActions,
  PVActionsMenuItem,
} from '../../components/PVDataGrid/PVActionsMenu';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { ListActions } from '../../crud/CrudView';
import { MapsModel } from '../../models/maps.model';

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
      const defaultActions = createDefaultPVActions(t, editAction, removeAction);

      const reportsAction: PVActionsMenuItem<MapsModel> = {
        label: t('common.reports', 'Reports'),
        icon: AssignmentOutlinedIcon,
        onClick: (mapRecord) => {
          actions?.onReports?.(mapRecord);
        },
      };

      return [defaultActions[0], reportsAction, defaultActions[1]];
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
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
          <PVActionsMenu<MapsModel> record={params.row} actions={getActions(params.row)} />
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

MapsList.defaultProps = {
  actions: undefined,
};

export default MapsList;
