import { DataLayePlotMap, MapScope } from '../types/map.types';

export interface MapResponse {
  id: string;
  name: string;
  owner: string;
  scope: MapScope;
  description: string;
  style_url: string;
  map_image: string;
  layers: DataLayePlotMap[];
  plots: DataLayePlotMap[];
}

export function toMapResponse(map: any): MapResponse {
  const datalayers: DataLayePlotMap[] = (map.dataValues.DataLayers ?? []).map(
    (dl: any) => {
      const configuration =
        dl.dataValues.map_datalayer?.dataValues?.configuration;
      return {
        id: dl.dataValues.id,
        name: dl.dataValues.name,
        configuration: (configuration as { [key: string]: string }) || {},
      };
    }
  );

  const plots: DataLayePlotMap[] = (map.dataValues.Plots ?? []).map(
    (plot: any) => ({
      id: plot.dataValues.id,
      name: plot.dataValues.name,
      configuration: plot.dataValues.configuration as { [key: string]: string },
    })
  );

  return {
    id: map.dataValues.id,
    name: map.dataValues.name,
    owner: map.dataValues.owner_id,
    scope: map.dataValues.scope_type,
    description: map.dataValues.description,
    style_url: map.dataValues.style_url,
    map_image: map.dataValues.map_image,
    layers: datalayers,
    plots,
  };
}
