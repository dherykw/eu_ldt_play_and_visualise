import { MapLayersPlots, MapScope } from '../types/map.types';

export interface MapResponse {
  id: string;
  name: string;
  owner: string;
  scope: MapScope;
  description: string;
  style_url: string;
  map_image: string;
  layers: MapLayersPlots[];
  plots: MapLayersPlots[];
}

export function toMapResponse(
  map: any,
  opts?: { dlRows?: any[]; plotRows?: any[] }
): MapResponse {
  const layers: MapLayersPlots[] = opts?.dlRows
    ? opts.dlRows
        .filter((r) => r?.DataLayers?.id)
        .map((r) => ({
          id: r.DataLayers.id,
          configuration: r.DataLayers.map_datalayer?.configuration ?? {},
        }))
    : ((map?.dataValues?.DataLayers ?? []) as any[]).map((dl) => ({
        id: dl?.dataValues?.id ?? dl?.id,
        configuration:
          dl?.dataValues?.map_datalayer?.dataValues?.configuration ??
          dl?.dataValues?.map_datalayer?.configuration ??
          dl?.map_datalayer?.configuration ??
          dl?.dataValues?.configuration ??
          dl?.configuration ??
          {},
      }));

  const plots: MapLayersPlots[] = opts?.plotRows
    ? opts.plotRows
        .filter((r) => r?.Plots?.id)
        .map((r) => ({
          id: r.Plots.id,
          configuration: r.Plots.map_plot?.configuration ?? {},
        }))
    : ((map?.dataValues?.Plots ?? []) as any[]).map((p) => ({
        id: p?.dataValues?.id ?? p?.id,
        configuration:
          p?.dataValues?.map_plot?.dataValues?.configuration ??
          p?.dataValues?.map_plot?.configuration ??
          p?.map_plot?.configuration ??
          p?.dataValues?.configuration ??
          p?.configuration ??
          {},
      }));

  return {
    id: map?.dataValues?.id ?? map?.id,
    name: map?.dataValues?.name ?? map?.name,
    owner: map?.dataValues?.owner_id ?? map?.owner_id,
    scope: map?.dataValues?.scope_type ?? map?.scope_type,
    description: map?.dataValues?.description ?? map?.description,
    style_url: map?.dataValues?.style_url ?? map?.style_url,
    map_image: map?.dataValues?.map_image ?? map?.map_image,
    layers,
    plots,
  };
}
