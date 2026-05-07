// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import { ReactElement, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import MapGrid, { type MapGridItem } from '../../components/KanbanView/MapGrid';
import { APP_ROUTES, BREADCRUMBS } from '../../config/routes.const';
import { useActiveSession } from '../../context/ActiveSessionContext';
import { useApiService } from '../../context/ApiServiceContext';
import { useReadOnly } from '../../context/ReadOnlyContext';
import { createCrudPageConfig } from '../../crud/createCrudPageConfig';
import { CrudPageManager } from '../../crud/CrudPageManager';
import type { ListActions, ListProps } from '../../crud/CrudView';
import { MapsFormData, MapsModel as MPModel } from '../../models/maps.model';
import MapsFilter from './MapsFilter';
import { MapsFormAdapter } from './MapsForms/MapsForm';
import DataList from './MapsList';

const DOMAIN = 'maps';

function MapGridWrapper({
  data,
  actions,
  pagination,
  currentPageSize,
  onPageChange,
  onPageSizeChange,
}: Readonly<ListProps<MPModel>>) {
  const { user } = useActiveSession();
  const isUserLoggedIn = !!user;

  const transformedData = useMemo(
    () =>
      data.map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        imageUrl: item.map_image,
        scope: item.scope,
        actions: item.actions,
      })) as MapGridItem[],
    [data],
  );

  const transformedActions = useMemo(
    () => actions as unknown as ListActions<MapGridItem>,
    [actions],
  );

  return (
    <MapGrid
      data={transformedData}
      actions={transformedActions}
      pagination={pagination}
      currentPageSize={currentPageSize}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      isUserLoggedIn={isUserLoggedIn}
    />
  );
}

const Maps = function MapsComponent(): ReactElement {
  const { id } = useParams();
  const navigate = useNavigate();
  const apiService = useApiService();
  const { setIsReadOnly } = useReadOnly();

  const recordLoader = useMemo(
    () =>
      id
        ? {
            recordId: id,
            loadById: async (recordId: string) => {
              const record = await apiService.request<MPModel>(`maps/${recordId}`, 'GET');
              setIsReadOnly(true);
              return record;
            },
            onNotFound: () => {
              navigate('/404');
            },
          }
        : undefined,
    [id, apiService, setIsReadOnly, navigate],
  );

  const config = useMemo(
    () =>
      createCrudPageConfig<MPModel, MapsFormData>({
        domain: DOMAIN,
        domainKey: `domains.${DOMAIN}`,
        breadcrumb: BREADCRUMBS.MAPS,
        components: {
          Filters: MapsFilter,
          List: DataList,
          FormComponent: MapsFormAdapter,
          kanbanViewComponent: MapGridWrapper,
        },
        viewMode: 'kanban',
        hasKanbanView: true,
        recordLoader,
        customHandlers: {
          onOpen: (record: MPModel) => {
            navigate(`${APP_ROUTES.MAPS_VISUALISATION}/${record.id}`);
          },
          onReports: (record: MPModel) => {
            navigate(`/maps_visualisation/${record.id}/reports`);
          },
        },
      }),
    [recordLoader, navigate],
  );

  return (
    <CrudPageManager
      domain={config.domain}
      domainKey={config.domainKey}
      breadcrumb={config.breadcrumb}
      components={config.components}
      viewMode={config.viewMode}
      hasKanbanView={config.hasKanbanView}
      recordLoader={config.recordLoader}
      customHandlers={config.customHandlers}
    />
  );
};

export default Maps;
