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
import { IApiService } from '../../services/api/IApiService';
import MapSummaryContent from './MapSummaryContent';
import MapSummaryDialog from './MapSummaryDialog';

interface MapSummaryProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly mapName: string;
  readonly mapStyle?: string;
  readonly mapScope?: string;
  readonly layers: MapLayer[];
  readonly plots: MapPlot[];
  readonly municipalities: string[];
}

function MapSummary({
  open,
  onClose,
  mapName,
  mapStyle,
  mapScope,
  layers,
  plots,
  municipalities,
}: MapSummaryProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;

  const {
    isLoading,
    error,
    municipalityData,
    dataLayersData,
    layersData,
    plotsData,
    mapStyleData,
  } = useMapSummaryData(open, apiService, municipalities, layers, plots, mapStyle);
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
          mapStyleData={mapStyleData}
          mapScope={mapScope}
          dataLayers={dataLayersData}
          municipality={municipalityData}
          layers={layersData}
          plots={plotsData}
          translation={t}
          onClose={onClose}
        />
      }
    />
  );
}

export default MapSummary;
