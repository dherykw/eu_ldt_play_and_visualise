// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { Box } from '@mui/material';
import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { StyleSpecification } from 'react-map-gl/maplibre';
import { GeographicalBoundary } from '../../../models/municipalities.model';
import { IApiService } from '../../../services/api';
import { mergeVisibilityFromCompare } from '../../../utils/mapCompareLayers';
import { useBatchExecutions } from '../../PVBatchGeneral/BatchExecutionsContext';
import { LayerConfig, MapBatchData, MapLibreErrorMessage, MapSource } from '../maps.interfaces';
import MapCompareOne from './MapCompareOne';

interface MapCompareProps {
  readonly apiService: IApiService;
  readonly sources: MapSource[];
  readonly layers: LayerConfig[];
  readonly interactiveLayers: string[];
  readonly mapStyleData?: StyleSpecification;
  readonly style: CSSProperties;
  readonly onMapError: (error: MapLibreErrorMessage) => void;
  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly onComparedLayersChange?: (layers: LayerConfig[]) => void;
  readonly is3DEnabled: boolean;
  readonly combineBoundary: GeographicalBoundary;
  readonly batchData?: MapBatchData[];
}

function MapCompare({
  apiService,
  sources,
  layers,
  interactiveLayers,
  mapStyleData,
  style,
  onMapError,
  isLoadingMapData,
  onFeatureClick,
  onComparedLayersChange,
  is3DEnabled,
  combineBoundary,
  batchData,
}: MapCompareProps): React.ReactElement {
  const [leftLayers, setLeftLayers] = useState<LayerConfig[]>(layers);
  const [rightLayers, setRightLayers] = useState<LayerConfig[]>(layers);
  const { selectedExecution } = useBatchExecutions();
  const savedBatchExecutionId = selectedExecution?.executionId;

  useEffect(() => {
    setLeftLayers(layers);
    setRightLayers(layers);
  }, [layers]);

  const compared = useMemo(
    () => mergeVisibilityFromCompare(layers, leftLayers, rightLayers),
    [layers, leftLayers, rightLayers],
  );

  useEffect(() => {
    onComparedLayersChange?.(compared);
  }, [compared, onComparedLayersChange]);

  return (
    <Box
      sx={{
        padding: '0px 16px 16px 16px',
        display: 'flex',
        flexDirection: 'row',
        width: '100%',
        gap: '8px',
        overflow: 'hidden',
      }}
      data-testid="map-compare"
    >
      <Box
        sx={{
          width: '100%',
          border: '1px solid #C4C9CF',
          borderTopLeftRadius: '8px',
          borderBottomLeftRadius: '8px',
        }}
        data-testid="map-compare-left"
      >
        <MapCompareOne
          apiService={apiService}
          sources={sources}
          layers={layers}
          interactiveLayers={interactiveLayers ?? []}
          mapStyleData={mapStyleData}
          style={{ ...style, borderBottomLeftRadius: '8px' }}
          onMapError={onMapError}
          isLoadingMapData={isLoadingMapData}
          onFeatureClick={onFeatureClick}
          onLayersChange={setLeftLayers}
          is3DEnabled={is3DEnabled}
          combineBoundary={combineBoundary}
          batchData={batchData}
          savedBatchExecutionId={savedBatchExecutionId}
        />
      </Box>
      <Box
        sx={{
          width: '100%',
          border: '1px solid #C4C9CF',
          borderTopRightRadius: '8px',
          borderBottomRightRadius: '8px',
        }}
        data-testid="map-compare-right"
      >
        <MapCompareOne
          apiService={apiService}
          sources={sources}
          layers={layers}
          interactiveLayers={interactiveLayers ?? []}
          mapStyleData={mapStyleData}
          style={{ ...style, borderBottomRightRadius: '8px' }}
          onMapError={onMapError}
          isLoadingMapData={isLoadingMapData}
          onFeatureClick={onFeatureClick}
          onLayersChange={setRightLayers}
          is3DEnabled={is3DEnabled}
          combineBoundary={combineBoundary}
          batchData={batchData}
          savedBatchExecutionId={savedBatchExecutionId}
        />
      </Box>
    </Box>
  );
}

export default MapCompare;

MapCompare.defaultProps = {
  mapStyleData: undefined,
  onFeatureClick: undefined,
  onComparedLayersChange: undefined,
};
