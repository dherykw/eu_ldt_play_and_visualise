// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import Box from '@mui/material/Box';
import { GridColDef } from '@mui/x-data-grid';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { createMapsPVActions } from '../../components/PVDataGrid/createMapsPVActions';
import PVActionsMenu from '../../components/PVDataGrid/PVActionsMenu';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { useActiveSession } from '../../context/ActiveSessionContext';
import type { ListActions } from '../../crud/CrudView';
import { MapsModel } from '../../models/maps.model';
import { renderCellWithEllipsis } from '../../utils/ellipsis.utils';

interface MapsListProps {
  readonly data: MapsModel[];
  readonly actions?: ListActions<MapsModel>;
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

function MapsList({
  data,
  actions,
  pagination,
  currentPageSize,
  onPageChange,
  onPageSizeChange,
}: MapsListProps) {
  const { t } = useTranslation();
  const { user } = useActiveSession();
  const isUserLoggedIn = !!user;

  const muiPage = pagination ? pagination.page - 1 : 0;

  const handlePageChange = (muiPage: number) => {
    onPageChange?.(muiPage + 1);
  };

  const getActions = useCallback(
    (record: MapsModel) =>
      createMapsPVActions(t, {
        onOpen: actions?.onOpen ? () => actions.onOpen?.(record) : undefined,
        onEdit: isUserLoggedIn && actions?.onEdit ? () => actions.onEdit?.(record) : undefined,
        onReports:
          actions?.onReports && record.actions?.reports
            ? () => actions.onReports?.(record)
            : undefined,
        onRemove:
          isUserLoggedIn && actions?.onRemove ? () => actions.onRemove?.(record) : undefined,
      }),
    [t, actions, isUserLoggedIn],
  );

  const columns: GridColDef<MapsModel>[] = [
    {
      field: 'name',
      headerName: t('domains.maps.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: renderCellWithEllipsis,
    },
    {
      field: 'scope',
      headerName: t('domains.maps.fields.scope'),
      flex: 0.7,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => {
        const scope = params.value as string;
        return scope ? t(`domains.maps.scopeTypes.${scope.toUpperCase()}`) : '-';
      },
    },
    {
      field: 'style_url_name',
      headerName: t('domains.maps.fields.style'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => {
        const styleUrlName = params.value as string | undefined;
        if (!styleUrlName) return '-';
        return styleUrlName;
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

MapsList.defaultProps = {
  actions: undefined,
};

export default MapsList;
