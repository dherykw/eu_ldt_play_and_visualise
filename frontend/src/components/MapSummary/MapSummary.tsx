// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { MapLayer, MapPlot } from '../../models/maps.model';
import { MunicipalitiesModel } from '../../models/municipalities.model';
import { IApiService } from '../../services/api/IApiService';
import MapSummaryDialog from './MapSummaryDialog';

interface MapSummaryProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly mapName: string;
  readonly mapDescription: string;
  readonly mapStyle?: string;
  readonly layers: MapLayer[];
  readonly plots: MapPlot[];
  readonly municipalities: string[];
}

interface SummaryData {
  municipalityDetails: MunicipalitiesModel[];
  dataLayersInfo: Map<string, unknown>;
}

function MapSummary({
  open,
  onClose,
  mapName,
  mapDescription,
  mapStyle,
  layers,
  plots,
  municipalities,
}: MapSummaryProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;

  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  console.log('Layers Summary:', layers);
  console.log('Plots Summary:', plots);
  console.log('Municipalities Summary:', municipalities);

  useEffect(() => {
    if (!open) return;

    const fetchSummaryData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Obtener información de municipalities
        const municipalityDetails = await Promise.all(
          municipalities.map((id) =>
            apiService.request<MunicipalitiesModel>(`municipalities/${id}`, 'GET'),
          ),
        );

        console.log('Municipality Details:', municipalityDetails);

        const uniqueDataLayerIds = new Set(layers.map((layer) => layer.id).filter(Boolean));

        const dataLayersInfo = new Map();
        await Promise.all(
          Array.from(uniqueDataLayerIds).map(async (dataLayerId) => {
            try {
              const dataLayerInfo = await apiService.request(`dataLayers/${dataLayerId}`, 'GET');
              dataLayersInfo.set(dataLayerId, dataLayerInfo);
            } catch (err) {
              console.error(`Error fetching dataLayer ${dataLayerId}:`, err);
            }
          }),
        );

        console.log('Data Layers Info:', dataLayersInfo);

        setSummaryData({
          municipalityDetails,
          dataLayersInfo,
        });
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchSummaryData();
  }, [open, municipalities, layers, apiService]);

  return (
    <MapSummaryDialog
      open={open}
      onClose={onClose}
      translation={t}
      isLoading={isLoading}
      content={
        <div>
          {isLoading && <p>Loading...</p>}
          {error && <p>Error: {error.message}</p>}
          {!isLoading && !error && (
            <>
              <h3>Map Name: {mapName}</h3>
              <p>Description: {mapDescription}</p>
              <p>Style: {mapStyle || 'N/A'}</p>
              <p>Layers: {layers.length}</p>
              <p>Plots: {plots.length}</p>
              <p>Municipalities: {summaryData?.municipalityDetails.length || 0}</p>
              <p>Data Layers: {summaryData?.dataLayersInfo.size || 0}</p>
            </>
          )}
        </div>
      }
    />
  );
}

export default MapSummary;
