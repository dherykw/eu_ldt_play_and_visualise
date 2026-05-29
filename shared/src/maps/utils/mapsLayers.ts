// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { Expression, ExpressionSpecification, Layer } from "mapbox-gl";

export interface Configuration {
  key: string;
  [key: string]: string;
}

export interface MapLayersPlots {
  id: string;
  layerId?: string;
  configuration: Configuration;
}

export type MappedLayerData = {
  layer: Layer;
  beforeId?: string;
};

export const LAYER_TYPES = [
  "fill",
  "line",
  "circle",
  "symbol",
  "fill-extrusion",
];
export const LAYER_TYPES_WITH_TEXT_FIELD = ["symbol", "fill-extrusion"];

const DEFAULT_OPACITY = 1;
const DEFAULT_LINE_WIDTH = 2;
const DEFAULT_CIRCLE_RADIUS = 5;

export const getSourceKey = (layer: MapLayersPlots): string => {
  const sourceKey = layer.configuration?.batchExecutionId
    ? `${layer.id}::${layer.configuration.batchExecutionId}`
    : layer.id;

  return sourceKey;
};

export const sortLayers = (layers: MapLayersPlots[]): MapLayersPlots[] => {
  const layerMap = new Map<string, MapLayersPlots>();
  const inDegree = new Map<string, number>();
  const dependentsMap = new Map<string, string[]>();

  layers.forEach((layer) => {
    const { key } = layer.configuration;
    layerMap.set(key, layer);
    inDegree.set(key, 0);
    dependentsMap.set(key, []);
  });

  layers.forEach((layer) => {
    const { key } = layer.configuration;
    const dependencyKey = layer.configuration.beforeKey;

    if (dependencyKey && layerMap.has(dependencyKey)) {
      inDegree.set(key, (inDegree.get(key) ?? 0) + 1);
      dependentsMap.get(dependencyKey)?.push(key);
    }
  });

  const queue: MapLayersPlots[] = layers.filter(
    (layer) => inDegree.get(layer.configuration.key) === 0,
  );

  const sortedLayers: MapLayersPlots[] = [];
  while (queue.length > 0) {
    const currentLayer = queue.shift();
    if (!currentLayer) continue;
    sortedLayers.push(currentLayer);

    const currentKey = currentLayer.configuration.key;
    const dependents = dependentsMap.get(currentKey) ?? [];

    dependents.forEach((dependentKey) => {
      const currentDegree = inDegree.get(dependentKey);
      if (currentDegree !== undefined) {
        inDegree.set(dependentKey, currentDegree - 1);
        if (inDegree.get(dependentKey) === 0) {
          const dependentLayer = layerMap.get(dependentKey);
          if (dependentLayer) {
            queue.push(dependentLayer);
          }
        }
      }
    });
  }

  return sortedLayers;
};

const getOpacity = (value: string | undefined): number => {
  if (value === undefined) {
    return DEFAULT_OPACITY;
  }
  const parsed = Number.parseFloat(value) / 100;
  if (!Number.isNaN(parsed)) {
    return Math.max(0, Math.min(DEFAULT_OPACITY, parsed));
  }
  return DEFAULT_OPACITY;
};

const getLayerVisibility = (
  visibility: string | undefined,
): "visible" | "none" => {
  const isVisible = visibility === "true";
  return isVisible ? "visible" : "none";
};

const getBeforeId = (value: string | undefined | null): string | undefined => {
  if (value === null || value === undefined || value === "") {
    return undefined;
  }
  return value;
};

export const mapFillLayerProps = (
  layer: MapLayersPlots,
  sourceKey: string,
): { layer: Layer; beforeId?: string } => {
  const { configuration } = layer;
  const result = {
    layer: {
      id: layer.configuration.key,
      type: "fill",
      source: sourceKey,
      paint: {
        "fill-color": [
          "get",
          `pv-color-${layer.configuration.type}`,
        ] as Expression,
        "fill-opacity": getOpacity(configuration.opacity),
      },
      layout: {
        visibility: getLayerVisibility(String(configuration.visibility)),
      },
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

export const mapLineLayerProps = (
  layer: MapLayersPlots,
  sourceKey: string,
): MappedLayerData => {
  const { configuration } = layer;
  const result = {
    layer: {
      id: layer.configuration.key,
      type: "line",
      source: sourceKey,
      paint: {
        "line-color": [
          "get",
          `pv-color-${layer.configuration.type}`,
        ] as Expression,
        "line-width": Number.isNaN(Number.parseFloat(configuration.width))
          ? DEFAULT_LINE_WIDTH
          : Number.parseFloat(configuration.width),
        "line-opacity": getOpacity(configuration.opacity),
      },
      layout: {
        visibility: getLayerVisibility(String(configuration.visibility)),
        "line-cap":
          (configuration.lineCap as "butt" | "round" | "square") || "butt",
        "line-join":
          (configuration.lineJoin as "bevel" | "round" | "miter") || "miter",
      },
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

export const mapSymbolLayerProps = (
  layer: MapLayersPlots,
  sourceKey: string,
): MappedLayerData => {
  const { configuration } = layer;
  const result = {
    layer: {
      id: layer.configuration.key,
      type: "symbol",
      source: sourceKey,
      paint: {
        "text-opacity": getOpacity(configuration.opacity),
        "text-halo-color": "#FFFFFF",
        "text-halo-width": 1,
        "text-color": [
          "get",
          `pv-color-${layer.configuration.type}`,
        ] as Expression,
      },
      layout: {
        visibility: getLayerVisibility(String(configuration.visibility)),
        "text-size": 12,
        ...(configuration.mapFonts && {
          "text-font": [configuration.mapFonts],
        }),
        "text-allow-overlap": false,
        "text-anchor": "bottom",
        "text-offset": [0, -0.3],
        ...(configuration.propField && {
          "text-field": ["get", configuration.propField],
        }),
      },
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

export const mapCircleLayerProps = (
  layer: MapLayersPlots,
  sourceKey: string,
): MappedLayerData => {
  const { configuration } = layer;
  const circleRadiusExpression: Expression = [
    "interpolate",
    ["linear"],
    ["zoom"],
    0,
    1,
    3,
    Number.isNaN(Number.parseFloat(configuration.radius))
      ? DEFAULT_CIRCLE_RADIUS
      : Number.parseFloat(configuration.radius),
  ];
  const result = {
    layer: {
      id: layer.configuration.key,
      type: "circle",
      source: sourceKey,
      paint: {
        "circle-color": [
          "get",
          `pv-color-${layer.configuration.type}`,
        ] as Expression,
        "circle-radius": circleRadiusExpression,
        "circle-opacity": getOpacity(configuration.opacity),
      },
      layout: {
        visibility: getLayerVisibility(String(configuration.visibility)),
      },
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

export const mapRasterLayerProps = (
  layer: MapLayersPlots,
  sourceKey: string,
): MappedLayerData => {
  const { configuration } = layer;
  const result = {
    layer: {
      id: layer.configuration.key,
      type: "raster",
      source: sourceKey,
      paint: {
        "raster-opacity": getOpacity(configuration.opacity),
      },
      layout: {
        visibility: getLayerVisibility(String(configuration.visibility)),
      },
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

export type LengthUnit = "M" | "DM" | "CM" | "MM";

const conversionFactors: Record<LengthUnit, number> = {
  M: 1,
  DM: 10,
  CM: 100,
  MM: 1000,
};

export const mapFillExtrusionLayerProps = (
  layer: MapLayersPlots,
  sourceKey: string,
): MappedLayerData => {
  const { configuration } = layer;
  const unit = configuration.unit.toUpperCase() as LengthUnit;
  const divisor = conversionFactors[unit] || 1;
  let heightExpression;

  const heightAsNumber = Number.parseFloat(configuration.height);
  const isNumeric = !Number.isNaN(heightAsNumber);

  if (divisor === 1) {
    heightExpression = isNumeric
      ? heightAsNumber
      : ["get", configuration.height];
  } else {
    heightExpression = isNumeric
      ? heightAsNumber / divisor
      : ["/", ["get", configuration.height], divisor];
  }

  const result = {
    layer: {
      id: layer.configuration.key,
      type: "fill-extrusion",
      source: sourceKey,
      paint: {
        "fill-extrusion-opacity": getOpacity(configuration.opacity),
        "fill-extrusion-color": ["get", `pv-color-${layer.configuration.type}`],
        "fill-extrusion-height": heightExpression as ExpressionSpecification,
      },
      layout: {
        visibility: getLayerVisibility(String(configuration.visibility)),
      },
    } as Layer,
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };

  return result;
};

const layerMappers: {
  [key: string]: (layer: MapLayersPlots, sourceKey: string) => MappedLayerData;
} = {
  fill: mapFillLayerProps,
  line: mapLineLayerProps,
  symbol: mapSymbolLayerProps,
  circle: mapCircleLayerProps,
  raster: mapRasterLayerProps,
  "fill-extrusion": mapFillExtrusionLayerProps,
};

export const mapLayerConfigToLayerProps = (
  layer: MapLayersPlots,
  sourceKey: string,
): MappedLayerData => {
  const layersWithoutSource = ["background", "custom"];
  const { configuration } = layer;

  if (layersWithoutSource.includes(configuration.type)) {
    return {
      layer: {
        id: configuration.key,
        type: configuration.type,
      },
    };
  }

  const mapper = layerMappers[configuration.type];
  if (mapper) {
    return mapper(layer, sourceKey);
  }

  return {
    layer: {
      id: configuration.key,
      type: configuration.type,
      source: sourceKey,
    },
  };
};
