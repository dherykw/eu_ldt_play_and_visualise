// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import ScatterPlotOutlinedIcon from '@mui/icons-material/ScatterPlotOutlined';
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
import { DataLayerModel } from '../../models/dataLayers.model';
import { renderCellWithEllipsis } from '../../utils/ellipsis.utils';

interface DataLayersListProps {
  readonly data: DataLayerModel[];
  readonly actions: ListActions<DataLayerModel>;
  readonly checkboxSelection: boolean;
  readonly pagination?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  readonly currentPageSize?: number;
  readonly onPageChange?: (page: number) => void;
  readonly onPageSizeChange?: (pageSize: number) => void;
}

function DataLayersList({
  data,
  actions,
  checkboxSelection,
  pagination,
  currentPageSize,
  onPageChange,
  onPageSizeChange,
}: DataLayersListProps) {
  const { t } = useTranslation();

  const muiPage = pagination ? pagination.page - 1 : 0;

  const handlePageChange = (muiPage: number) => {
    onPageChange?.(muiPage + 1);
  };

  const getActions = useCallback(
    (record: DataLayerModel) => {
      const editAction = () => actions?.onEdit?.(record);
      const removeAction = () => actions?.onRemove?.(record);
      const defaultActions = createDefaultPVActions(t, editAction, removeAction);

      const plotsAction: PVActionsMenuItem<DataLayerModel> = {
        label: t('maps.plots', 'Plots'),
        icon: ScatterPlotOutlinedIcon,
        onClick: (dataLayerRecord) => {
          actions?.onPlots?.(dataLayerRecord);
        },
      };

      return [defaultActions[0], plotsAction, defaultActions[1]];
    },
    [t, actions],
  );

  const columns: GridColDef<DataLayerModel>[] = [
    {
      field: 'name',
      headerName: t('domains.dataLayers.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: renderCellWithEllipsis,
    },
    {
      field: 'type',
      headerName: t('domains.dataLayers.fields.type'),
      flex: 0.7,
      minWidth: 150,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => t(`domains.dataLayers.dataLayerTypes.${params?.value}`),
    },
    {
      field: 'dataSource',
      headerName: t('domains.dataLayers.fields.dataSource'),
      flex: 1.2,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) => row?.dataSource?.name,
      renderCell: renderCellWithEllipsis,
    },
    {
      field: 'plotsCount',
      headerName: t('maps.plots'),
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
          <PVActionsMenu<DataLayerModel> record={params.row} actions={getActions(params.row)} />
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
      serverPagination={!!pagination}
      totalRows={pagination?.total}
      currentPage={muiPage}
      currentPageSize={currentPageSize}
      onPageChange={handlePageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
}
export default DataLayersList;
