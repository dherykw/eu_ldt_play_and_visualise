import { useEffect, useState } from 'react';
import { DataLayerModel } from '../models/dataLayers.model';
import { MapLayer, MapPlot } from '../models/maps.model';
import { MunicipalitiesModel } from '../models/municipalities.model';
import { PlotsModel } from '../models/plots.model';
import { IApiService } from '../services/api';
import { LayerMapSummary, PlotMapSummary } from '../utils/mapSummary';

export function useMapSummaryData(
  open: boolean,
  api: IApiService,
  municipalities: string[],
  layers: MapLayer[],
  plots: MapPlot[],
  mapStyle?: string,
) {
  const [municipalityData, setMunicipalityData] = useState<MunicipalitiesModel[]>([]);
  const [dataLayersData, setDataLayersData] = useState<DataLayerModel[]>([]);
  const [layersData, setLayersData] = useState<LayerMapSummary[]>([]);
  const [plotsData, setPlotsData] = useState<PlotMapSummary[]>([]);
  const [mapStyleData, setMapStyleData] = useState<string>('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!open) return;

    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // fetch municipalities
        const municipalityDetails = await Promise.all(
          municipalities.map((id) =>
            api.request<MunicipalitiesModel>(`municipalities/${id}`, 'GET'),
          ),
        );
        setMunicipalityData(municipalityDetails);

        // gather unique dataLayerIds
        const layerIds = layers.map((l) => l.id);
        const plotIds = plots.map((p) => p.configuration?.dataLayerId).filter(Boolean);

        const allIds = [...layerIds, ...plotIds];
        if (mapStyle) allIds.push(mapStyle);

        const uniqueIds = [...new Set(allIds)];

        // fetch data layers
        const dataLayersInfo = await Promise.all(
          uniqueIds.map((id) => api.request<DataLayerModel>(`dataLayers/${id}`, 'GET')),
        );
        setDataLayersData(dataLayersInfo);

        // resolve base style name
        if (mapStyle) {
          const base = dataLayersInfo.find((d) => d.id === mapStyle);
          setMapStyleData(base?.name || 'Unknown Base Layer');
        }

        const dataLayerNameMap = new Map(dataLayersInfo.map((dl) => [dl.id, dl.name]));

        // enrich layers
        setLayersData(
          layers.map((l) => ({
            ...l,
            dataLayerName: dataLayerNameMap.get(l.id) || 'Unknown DataLayer',
          })),
        );

        // fetch plot details + enrich them
        const plotDetails = await Promise.all(
          plots.map(async (plot) => {
            const id = plot.configuration?.dataLayerId;
            const full = await api.request<PlotsModel>(`dataLayers/${id}/plots/${plot.id}`, 'GET');
            return {
              ...full,
              dataLayerName: dataLayerNameMap.get(id) || 'Unknown DataLayer',
            };
          }),
        );

        setPlotsData(plotDetails);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [open, api, municipalities, layers, plots, mapStyle]);

  return {
    isLoading,
    error,
    municipalityData,
    dataLayersData,
    layersData,
    plotsData,
    mapStyleData,
  };
}
