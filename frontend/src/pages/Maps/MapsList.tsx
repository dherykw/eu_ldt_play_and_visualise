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
import PVActionsMenu from '../../components/PVDataGrid/PVActionsMenu';
import { createMapsPVActions } from '../../components/PVDataGrid/createMapsPVActions';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import type { ListActions } from '../../crud/CrudView';
import { MapsModel } from '../../models/maps.model';
import { DataLayerModel } from '../../models/dataLayers.model';
import { useApiService } from '../../context/ApiServiceContext';
import { renderCellWithEllipsis } from '../../utils/ellipsis.utils';

interface MapsListProps {
  readonly data: MapsModel[];
  readonly actions?: ListActions<MapsModel>;
  readonly checkboxSelection: boolean;
}

function MapsList({ data, actions, checkboxSelection }: MapsListProps) {
  const { t } = useTranslation();
  const apiService = useApiService();
  const [dataLayersMap, setDataLayersMap] = useState<Record<string, string>>({});
  const [isLoadingDataLayers, setIsLoadingDataLayers] = useState(true);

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
    />
  );
}

MapsList.defaultProps = {
  actions: undefined,
};

export default MapsList;
