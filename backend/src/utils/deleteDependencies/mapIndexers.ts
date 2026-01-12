import { Map as MapModel } from '../../models/map.model.js';
import {
    IDataLayer,
    MapWithActions,
} from '../../types/deleteDependencies.types.js';

export function indexMapsByStyleUrl(
  maps: MapModel[]
): Map<string, MapWithActions[]> {
  const mapsByStyleUrl = new Map<string, MapWithActions[]>();

  maps.forEach((map) => {
    const mapJson = map.toJSON() as unknown as MapWithActions;
    const styleUrl = mapJson.style_url;

    if (!mapsByStyleUrl.has(styleUrl)) {
      mapsByStyleUrl.set(styleUrl, []);
    }
    mapsByStyleUrl.get(styleUrl)!.push(mapJson);
  });

  return mapsByStyleUrl;
}

export function mergeAdditionalMaps(
  dataLayers: IDataLayer[] | undefined,
  mapsByStyleUrl: Map<string, MapWithActions[]>
): void {
  dataLayers?.forEach((dataLayer) => {
    const additionalMaps = mapsByStyleUrl.get(dataLayer.id) ?? [];

    if (additionalMaps.length === 0) return;

    const existingMapIds = new Set(
      dataLayer.Maps?.map((m: MapWithActions) => m.id) ?? []
    );

    const newMaps = additionalMaps.filter(
      (m: MapWithActions) => !existingMapIds.has(m.id)
    );

    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    if (!dataLayer.Maps) {
      dataLayer.Maps = [];
    }

    dataLayer.Maps.push(...newMaps);
  });
}
