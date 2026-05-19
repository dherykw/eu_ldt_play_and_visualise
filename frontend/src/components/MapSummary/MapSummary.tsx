// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useMapSummaryData } from '../../hooks/useMapSummaryData';
import { MapLayer, MapPlot } from '../../models/maps.model';
import { MunicipalitiesModel } from '../../models/municipalities.model';
import { IApiService } from '../../services/api/IApiService';
import MapSummaryContent from './MapSummaryContent';
import MapSummaryDialog from './MapSummaryDialog';

interface MapSummaryProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly mapName: string;
  readonly mapStyleId?: string;
  readonly mapStyleName?: string;
  readonly mapScope?: string;
  readonly layers: MapLayer[];
  readonly plots: MapPlot[];
  readonly municipalities: MunicipalitiesModel[];
  readonly isUserLoggedInAndHasRole: boolean;
}

function MapSummary({
  open,
  onClose,
  mapName,
  mapStyleId,
  mapStyleName,
  mapScope,
  layers,
  plots,
  municipalities,
  isUserLoggedInAndHasRole,
}: MapSummaryProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;

  const { isLoading, error, dataLayersData, layersData, plotsData } = useMapSummaryData(
    open,
    apiService,
    municipalities,
    layers,
    plots,
    isUserLoggedInAndHasRole,
    mapStyleId,
  );
  return (
    <MapSummaryDialog
      open={open}
      onClose={onClose}
      translation={t}
      isLoading={isLoading}
      hasError={!!error}
      content={
        <MapSummaryContent
          isLoading={isLoading}
          error={error ? error.message : null}
          mapName={mapName}
          mapStyleData={mapStyleName}
          mapScope={mapScope}
          dataLayers={dataLayersData}
          municipality={municipalities}
          layers={layersData}
          plots={plotsData}
          translation={t}
          onClose={onClose}
          isUserLoggedInAndHasRole={isUserLoggedInAndHasRole}
        />
      }
    />
  );
}

export default MapSummary;
