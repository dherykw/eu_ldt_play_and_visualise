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
import PVActionsMenu, {
  createDefaultPVActions,
  PVActionsMenuItem,
} from '../../components/PVDataGrid/PVActionsMenu';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { ListActions } from '../../crud/CrudView';
import { ReportsModel } from '../../models/reports.model';
import { parseRRULE } from '../../utils/reportsUtils';
import { formatDateTime } from '../../utils/dateUtils';

interface AllReportsListProps {
  readonly data: ReportsModel[];
  readonly actions: ListActions<ReportsModel>;
  readonly checkboxSelection: boolean;
  readonly mapNames: Record<string, string>;
  readonly isUserRole?: boolean;
}

function AllReportsList({
  data,
  actions,
  checkboxSelection,
  mapNames,
  isUserRole = false,
}: AllReportsListProps) {
  const { t } = useTranslation();

  const getFrequencyLabel = useCallback(
    (record: ReportsModel): string => {
      if (!record.frecuency) return '-';
      try {
        const parsed = parseRRULE(record.frecuency);
        const freqTypeMap: Record<string, string> = {
          ONE_TIME: 'oneTime',
          WEEKLY: 'weekly',
          MONTHLY: 'monthly',
          CUSTOM: 'custom',
        };
        const freqTypeKey = freqTypeMap[parsed.freqType];
        return freqTypeKey ? t(`domains.reports.frequency.${freqTypeKey}`) : '-';
      } catch {
        return '-';
      }
    },
    [t],
  );

  const getActions = useCallback(
    (record: ReportsModel) => {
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

      if (isUserRole) {
        return [detailsAction, instanceHistoryAction];
      }

      const editAction = () => actions?.onEdit?.(record);
      const removeAction = () => actions?.onRemove?.(record);
      const defaultActions = createDefaultPVActions(t, editAction, removeAction);

      return [detailsAction, instanceHistoryAction, ...defaultActions];
    },
    [t, actions, isUserRole],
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
      field: 'map_id',
      headerName: t('domains.reports.fields.map'),
      flex: 0.6,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) => mapNames[row.map_id] || '',
      renderCell: (params) => <Box>{mapNames[params.row.map_id] || '-'}</Box>,
    },
    {
      field: 'scope',
      headerName: t('domains.reports.fields.scope'),
      flex: 0.5,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => <Box>{t(`domains.reports.scope.${params.value.toLowerCase()}`)}</Box>,
    },
    {
      field: 'instances',
      headerName: t('domains.reports.fields.instances'),
      flex: 0.4,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) => row.instances ?? 0,
      renderCell: (params) => <Box>{params.value}</Box>,
    },
    {
      field: 'frecuency',
      headerName: t('domains.reports.fields.frequency'),
      flex: 0.5,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => <Box>{getFrequencyLabel(params.row)}</Box>,
    },
    {
      field: 'next_run',
      headerName: t('domains.reports.fields.next_run'),
      flex: 0.6,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => <Box>{formatDateTime(params.value)}</Box>,
    },
    {
      field: 'actions',
      renderHeader: () => null,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
          <PVActionsMenu<ReportsModel> record={params.row} actions={getActions(params.row)} />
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
export default AllReportsList;
