// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import Box from '@mui/material/Box';
import { GridColDef } from '@mui/x-data-grid';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined';
import {
  createDefaultPVActions,
  PVActionsMenuItem,
} from '../../components/PVDataGrid/PVActionsMenu';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { ListActions } from '../../crud/CrudView';
import { ReportsModel } from '../../models/reports.model';
import { getFrequencyLabel } from './utils/reportsList.utils';
import {
  createScopeColumn,
  createInstancesColumn,
  createFrequencyColumn,
  createNextRunColumn,
  createActionsColumn,
} from './utils/reportsColumns.utils';

interface ReportsListProps {
  readonly data: ReportsModel[];
  readonly actions: ListActions<ReportsModel>;
  readonly checkboxSelection: boolean;
}

function ReportsList({ data, actions, checkboxSelection }: ReportsListProps) {
  const { t } = useTranslation();

  const getFrequencyLabelCallback = useCallback(
    (record: ReportsModel): string => getFrequencyLabel(record, t),
    [t],
  );

  const getActions = useCallback(
    (record: ReportsModel) => {
      const editAction = () => actions?.onEdit?.(record);
      const removeAction = () => actions?.onRemove?.(record);
      const defaultActions = createDefaultPVActions(t, editAction, removeAction);

      const detailsAction: PVActionsMenuItem<ReportsModel> = {
        label: t('common.details'),
        icon: InfoOutlinedIcon,
        onClick: (reportRecord) => {
          actions?.onDetails?.(reportRecord);
        },
      };

      const instanceHistoryAction: PVActionsMenuItem<ReportsModel> = {
        label: t('domains.reports.instance_history'),
        icon: RestoreOutlinedIcon,
        onClick: (reportRecord) => {
          actions?.onInstanceHistory?.(reportRecord);
        },
      };

      return [detailsAction, instanceHistoryAction, ...defaultActions];
    },
    [t, actions],
  );

  const columns: GridColDef<ReportsModel>[] = [
    {
      field: 'name',
      headerName: t('domains.reports.fields.name'),
      flex: 0.6,
      sortable: true,
      disableColumnMenu: true,
    },
    {
      field: 'description',
      headerName: t('domains.reports.fields.description'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => (
        <Box
          sx={{
            width: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={params.value}
        >
          {params.value}
        </Box>
      ),
    },
    createScopeColumn(t),
    createInstancesColumn(t),
    createFrequencyColumn(t, getFrequencyLabelCallback),
    createNextRunColumn(t),
    createActionsColumn(getActions, true),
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
export default ReportsList;
