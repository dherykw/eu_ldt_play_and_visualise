// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import Box from '@mui/material/Box';
import { GridColDef } from '@mui/x-data-grid';
import { TFunction } from 'i18next';
import PVActionsMenu, { PVActionsMenuItem } from '../../../components/PVDataGrid/PVActionsMenu';
import { ReportsModel } from '../../../models/reports.model';
import { formatDateTime } from '../../../utils/dateUtils';

export const createScopeColumn = (t: TFunction): GridColDef<ReportsModel> => ({
  field: 'scope',
  headerName: t('domains.reports.fields.scope'),
  flex: 0.5,
  sortable: true,
  disableColumnMenu: true,
  renderCell: (params) => <Box>{t(`domains.reports.scope.${params.value.toLowerCase()}`)}</Box>,
});

export const createInstancesColumn = (t: TFunction): GridColDef<ReportsModel> => ({
  field: 'instances',
  headerName: t('domains.reports.fields.instances'),
  flex: 0.4,
  sortable: true,
  disableColumnMenu: true,
  valueGetter: (_value, row) => row.instances ?? 0,
  renderCell: (params) => <Box>{params.value}</Box>,
});

export const createFrequencyColumn = (
  t: TFunction,
  getFrequencyLabelCallback: (record: ReportsModel) => string,
): GridColDef<ReportsModel> => ({
  field: 'frecuency',
  headerName: t('domains.reports.fields.frequency'),
  flex: 0.5,
  sortable: true,
  disableColumnMenu: true,
  renderCell: (params) => <Box>{getFrequencyLabelCallback(params.row)}</Box>,
});

export const createNextRunColumn = (t: TFunction): GridColDef<ReportsModel> => ({
  field: 'next_run',
  headerName: t('domains.reports.fields.next_run'),
  flex: 0.6,
  sortable: true,
  disableColumnMenu: true,
  renderCell: (params) => <Box>{formatDateTime(params.value)}</Box>,
});

export const createActionsColumn = (
  getActions: (record: ReportsModel) => PVActionsMenuItem<ReportsModel>[],
  flexWidth = false,
): GridColDef<ReportsModel> => ({
  field: 'actions',
  renderHeader: () => null,
  sortable: false,
  filterable: false,
  disableColumnMenu: true,
  renderCell: (params) => (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
      <PVActionsMenu<ReportsModel>
        record={params.row}
        actions={getActions(params.row)}
        flexWidth={flexWidth}
      />
    </Box>
  ),
});
