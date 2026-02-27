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
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createMapsPVActions } from '../../components/PVDataGrid/createMapsPVActions';
import PVActionsMenu from '../../components/PVDataGrid/PVActionsMenu';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { useApiService } from '../../context/ApiServiceContext';
import type { ListActions } from '../../crud/CrudView';
import { DataLayerModel } from '../../models/dataLayers.model';
import { MapsModel } from '../../models/maps.model';
import { renderCellWithEllipsis } from '../../utils/ellipsis.utils';

interface MapsListProps {
  readonly data: MapsModel[];
  readonly actions?: ListActions<MapsModel>;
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

function MapsList({
  data,
  actions,
  checkboxSelection,
  pagination,
  currentPageSize,
  onPageChange,
  onPageSizeChange,
}: MapsListProps) {
  const { t } = useTranslation();
  const apiService = useApiService();
  const [dataLayersMap, setDataLayersMap] = useState<Record<string, string>>({});
  const [isLoadingDataLayers, setIsLoadingDataLayers] = useState(true);

  const muiPage = pagination ? pagination.page - 1 : 0;

  const handlePageChange = (muiPage: number) => {
    onPageChange?.(muiPage + 1);
  };

  useEffect(() => {
    const fetchDataLayers = async () => {
      try {
        const response = await apiService.getAll<DataLayerModel>('dataLayers');
        const dataLayersArray =
          response && typeof response === 'object' && 'data' in response ? response.data : response;
        const map: Record<string, string> = {};
        dataLayersArray?.forEach((dl) => {
          map[dl.id] = dl.name;
        });
        setDataLayersMap(map);
      } finally {
        setIsLoadingDataLayers(false);
      }
    };
    void fetchDataLayers();
  }, [apiService]);

  const getActions = useCallback(
    (record: MapsModel) =>
      createMapsPVActions(t, {
        onEdit: actions?.onEdit ? () => actions.onEdit?.(record) : undefined,
        onReports: actions?.onReports ? () => actions.onReports?.(record) : undefined,
        onRemove: actions?.onRemove ? () => actions.onRemove?.(record) : undefined,
      }),
    [t, actions],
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
      field: 'style_url',
      headerName: t('domains.maps.fields.style'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => {
        const styleUrl = params.value as string | undefined;
        if (!styleUrl) return '-';
        return dataLayersMap[styleUrl] || styleUrl;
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

  if (isLoadingDataLayers) {
    return null;
  }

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

MapsList.defaultProps = {
  actions: undefined,
};

export default MapsList;
