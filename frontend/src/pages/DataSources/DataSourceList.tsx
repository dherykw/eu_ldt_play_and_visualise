// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import Box from '@mui/material/Box';
import { GridColDef } from '@mui/x-data-grid';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import PVActionsMenu, { createDefaultPVActions } from '../../components/PVDataGrid/PVActionsMenu';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { ListActions } from '../../crud/CrudView';
import { DataSourceModel } from '../../models/datasources.model';
import { renderCellWithEllipsis } from '../../utils/ellipsis.utils';

interface DataSourceListProps {
  readonly data: DataSourceModel[];
  readonly actions: ListActions<DataSourceModel>;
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

function DataSourceList({
  data,
  actions,
  pagination,
  currentPageSize,
  onPageChange,
  onPageSizeChange,
}: DataSourceListProps) {
  const { t } = useTranslation();

  const muiPage = pagination ? pagination.page - 1 : 0;

  const handlePageChange = (muiPage: number) => {
    onPageChange?.(muiPage + 1);
  };

  const getActions = useCallback(
    (record: DataSourceModel) => {
      const editAction = () => actions?.onEdit?.(record);
      const removeAction = () => actions?.onRemove?.(record);
      return createDefaultPVActions(t, editAction, removeAction);
    },
    [t, actions],
  );

  const columns: GridColDef<DataSourceModel>[] = [
    {
      field: 'name',
      headerName: t('domains.dataSources.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: renderCellWithEllipsis,
    },
    {
      field: 'sourceConfiguration',
      headerName: t('domains.dataSources.fields.sourceConfiguration.type'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => {
        const type = params.row?.sourceConfiguration?.type;
        return type ? t(`domains.dataSources.sourceType.${type}`) : '-';
      },
    },
    {
      field: 'securityConfiguration',
      headerName: t('domains.dataSources.fields.securityConfiguration.type'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => {
        const type = params.row?.securityConfiguration?.type;
        return type ? t(`domains.dataSources.securityType.${type}`) : '-';
      },
    },
    {
      field: 'actions',
      renderHeader: () => null,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
          <PVActionsMenu<DataSourceModel> record={params.row} actions={getActions(params.row)} />
        </Box>
      ),
    },
  ];

  return (
    <GenericDataGrid
      variants={{ scope: 'crud' }}
      rows={data}
      columns={columns}
      checkboxSelection
      disableRowSelectionOnClick
      data-testid="data-list"
      serverPagination={!!pagination}
      totalRows={pagination?.total}
      currentPage={muiPage}
      currentPageSize={currentPageSize}
      onPageChange={handlePageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
}

export default DataSourceList;
