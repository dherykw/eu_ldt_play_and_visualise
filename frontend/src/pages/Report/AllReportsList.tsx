// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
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
import { renderCellWithEllipsis } from '../../utils/ellipsis.utils';
import {
  createScopeColumn,
  createInstancesColumn,
  createFrequencyColumn,
  createNextRunColumn,
  createActionsColumn,
} from './utils/reportsColumns.utils';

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

  const getFrequencyLabelCallback = useCallback(
    (record: ReportsModel): string => getFrequencyLabel(record, t),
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
      renderCell: renderCellWithEllipsis,
    },
    {
      field: 'map_id',
      headerName: t('domains.reports.fields.map'),
      flex: 0.6,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) => mapNames[row.map_id] ?? '-',
      renderCell: renderCellWithEllipsis,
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
export default AllReportsList;
