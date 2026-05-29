// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from "vitest";
import { CirclePaint } from "mapbox-gl";
import {
  sortLayers,
  mapFillLayerProps,
  mapLineLayerProps,
  mapSymbolLayerProps,
  mapCircleLayerProps,
  mapRasterLayerProps,
  mapFillExtrusionLayerProps,
  mapLayerConfigToLayerProps,
  MapLayersPlots,
  getSourceKey,
} from "../../../src/maps/utils/mapsLayers.js";

describe("getSourceKey", () => {
  it("should return composite key when batchExecutionId is present", () => {
    const layer: MapLayersPlots = {
      id: "ABC",
      configuration: { key: "visual1", batchExecutionId: "batch1" },
    };
    expect(getSourceKey(layer)).toBe("ABC::batch1");
  });

  it("should return only id when batchExecutionId is not present", () => {
    const layer: MapLayersPlots = {
      id: "ABC",
      configuration: { key: "visual1" },
    };
    expect(getSourceKey(layer)).toBe("ABC");
  });

  it("should return only id when batchExecutionId is undefined", () => {
    const layer: MapLayersPlots = {
      id: "XYZ",
      configuration: { key: "visual2" },
    };
    expect(getSourceKey(layer)).toBe("XYZ");
  });
});

describe("sortLayers", () => {
  it("should correctly sort a simple dependency chain", () => {
    const layers: MapLayersPlots[] = [
      { id: "B", configuration: { key: "B", beforeKey: "A" } },
      { id: "A", configuration: { key: "A" } },
    ];
    const sorted = sortLayers(layers);
    expect(sorted.map((l) => l.configuration.key)).toEqual(["A", "B"]);
  });

  it("should correctly sort a more complex dependency chain", () => {
    const layers: MapLayersPlots[] = [
      { id: "C", configuration: { key: "C", beforeKey: "B" } },
      { id: "A", configuration: { key: "A" } },
      { id: "B", configuration: { key: "B", beforeKey: "A" } },
    ];
    const sorted = sortLayers(layers);
    expect(sorted.map((l) => l.configuration.key)).toEqual(["A", "B", "C"]);
  });

  it("should handle multiple layers without dependencies", () => {
    const layers: MapLayersPlots[] = [
      { id: "C", configuration: { key: "C" } },
      { id: "A", configuration: { key: "A" } },
      { id: "B", configuration: { key: "B" } },
    ];
    const sorted = sortLayers(layers);
    expect(sorted.length).toBe(3);
    expect(
      sorted.map((l) => l.configuration.key).sort((a, b) => a.localeCompare(b)),
    ).toEqual(["A", "B", "C"]);
  });

  it("should place dependent layers after their dependencies", () => {
    const layers: MapLayersPlots[] = [
      { id: "D", configuration: { key: "D", beforeKey: "B" } },
      { id: "A", configuration: { key: "A" } },
      { id: "C", configuration: { key: "C" } },
      { id: "B", configuration: { key: "B" } },
    ];
    const sorted = sortLayers(layers);
    const keyOrder = sorted.map((l) => l.configuration.key);
    expect(keyOrder.indexOf("B")).toBeLessThan(keyOrder.indexOf("D"));
  });

  it("should return an empty array for empty input", () => {
    expect(sortLayers([])).toEqual([]);
  });

  it("should handle a single populated places layer without beforeKey", () => {
    const layers: MapLayersPlots[] = [
      {
        id: "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270",
        configuration: {
          key: "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle",
          name: "Populated places",
          type: "circle",
          unit: "M",
          color:
            '{"type":"CAT","default":"#f5a623ff","propField":"iso_a2","catColors":{"ES":"blue","FR":"red"}}',
          height: "0",
          opacity: "100",
          color_type: "CAT",
          visibility: "true",
          interactive: "true",
          color_default: "#f5a623ff",
          color_propField: "iso_a2",
        },
      },
    ];
    const sorted = sortLayers(layers);
    expect(sorted).toHaveLength(1);
    expect(sorted[0].configuration.key).toBe(
      "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle",
    );
  });

  it("should handle filtered layers with filter() method", () => {
    const allLayers: MapLayersPlots[] = [
      {
        id: "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270",
        configuration: {
          key: "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle",
          name: "Populated places",
          type: "circle",
        },
      },
      {
        id: "other-id",
        configuration: {
          key: "other-key",
          name: "Other Layer",
          type: "fill",
        },
      },
    ];

    const onlyLayers = ["e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle"];
    const filteredLayers = allLayers.filter((layer) =>
      onlyLayers.includes(layer?.configuration?.key),
    );

    const sorted = sortLayers(filteredLayers);
    expect(sorted).toHaveLength(1);
    expect(sorted[0].configuration.key).toBe(
      "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle",
    );
  });

  it("should ignore missing dependencies when filtering layers", () => {
    const layers: MapLayersPlots[] = [
      {
        id: "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270",
        configuration: {
          key: "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle",
          name: "Populated places",
          type: "circle",
          beforeKey: "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-symbol",
        },
      },
    ];

    const sorted = sortLayers(layers);
    expect(sorted).toHaveLength(1);
    expect(sorted[0].configuration.key).toBe(
      "e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle",
    );
  });
});

describe("Layer Prop Mappers", () => {
  const baseLayerConfig: MapLayersPlots = {
    id: "source-123",
    configuration: {
      key: "layer-abc",
      type: "fill",
      name: "Test Layer",
      visibility: "true",
      color: "#ff0000",
      opacity: "50",
      beforeKey: "another-layer",
    },
  };

  describe("mapFillLayerProps", () => {
    it("should map a complete fill layer configuration", () => {
      const result = mapFillLayerProps(baseLayerConfig, baseLayerConfig.id);
      expect(result.layer.type).toBe("fill");
      expect(result.layer.id).toBe("layer-abc");
      expect(result.layer.source).toBe("source-123");
      expect(result.beforeId).toBe("another-layer");
      expect(result.layer.layout).toEqual({ visibility: "visible" });
      expect(result.layer.paint).toEqual({
        "fill-color": ["get", "pv-color-fill"],
        "fill-opacity": 0.5,
      });
    });

    it("should apply default values for a minimal fill layer", () => {
      const minimalLayer: MapLayersPlots = {
        id: "source-123",
        configuration: { key: "layer-abc", type: "fill", name: "Test" },
      };
      const result = mapFillLayerProps(minimalLayer, minimalLayer.id);
      expect(result.layer.layout).toEqual({ visibility: "none" });
      expect(result.layer.paint).toEqual({
        "fill-color": ["get", "pv-color-fill"],
        "fill-opacity": 1,
      });
    });
  });

  describe("mapLineLayerProps", () => {
    it("should map a complete line layer configuration", () => {
      const lineLayer = {
        ...baseLayerConfig,
        configuration: {
          ...baseLayerConfig.configuration,
          type: "line",
          width: "3",
          lineCap: "round",
          lineJoin: "round",
        },
      };
      const result = mapLineLayerProps(lineLayer, lineLayer.id);
      expect(result.layer.type).toBe("line");
      expect(result.layer.paint).toEqual({
        "line-color": ["get", "pv-color-line"],
        "line-opacity": 0.5,
        "line-width": 3,
      });
      expect(result.layer.layout).toHaveProperty("line-cap", "round");
      expect(result.layer.layout).toHaveProperty("line-join", "round");
    });
  });

  describe("mapSymbolLayerProps", () => {
    it("should map a symbol layer with a text field", () => {
      const symbolLayer = {
        ...baseLayerConfig,
        configuration: {
          ...baseLayerConfig.configuration,
          type: "symbol",
          propField: "name",
          mapFonts: "Arial Unicode MS Regular",
        },
      };
      const result = mapSymbolLayerProps(symbolLayer, symbolLayer.id);
      expect(result.layer.type).toBe("symbol");
      expect(result.layer.layout).toEqual(
        expect.objectContaining({
          "text-field": ["get", "name"],
          "text-font": ["Arial Unicode MS Regular"],
        }),
      );
      expect(result.layer.paint).toHaveProperty("text-color", [
        "get",
        "pv-color-symbol",
      ]);
    });
  });

  describe("mapCircleLayerProps", () => {
    it("should create a circle layer with a radius expression", () => {
      const circleLayer = {
        ...baseLayerConfig,
        configuration: {
          ...baseLayerConfig.configuration,
          type: "circle",
          radius: "10",
        },
      };
      const result = mapCircleLayerProps(circleLayer, circleLayer.id);
      const paintProps = result.layer.paint as CirclePaint;
      expect(result.layer.type).toBe("circle");
      expect(paintProps["circle-radius"]).toBeInstanceOf(Array);
      expect(paintProps["circle-radius"]).toContain(10);
    });
  });

  describe("mapRasterLayerProps", () => {
    it("should map a raster layer configuration", () => {
      const result = mapRasterLayerProps(baseLayerConfig, baseLayerConfig.id);
      expect(result.layer.type).toBe("raster");
      expect(result.layer.paint).toEqual({ "raster-opacity": 0.5 });
    });
  });

  describe("mapFillExtrusionLayerProps", () => {
    it("should correctly map a complete fill-extrusion layer configuration", () => {
      const extrusionLayer: MapLayersPlots = {
        id: "extrusion-source-id",
        configuration: {
          key: "extrusion-layer-key",
          type: "fill-extrusion",
          name: "Buildings",
          color: "#FFA500",
          opacity: "75",
          visibility: "true",
          height: "building_height",
          unit: "M",
          beforeKey: "another-layer",
        },
      };

      const result = mapFillExtrusionLayerProps(
        extrusionLayer,
        extrusionLayer.id,
      );
      expect(result.layer.type).toBe("fill-extrusion");
      expect(result.layer.id).toBe("extrusion-layer-key");
      expect(result.layer.source).toBe("extrusion-source-id");
      expect(result.beforeId).toBe("another-layer");
      expect(result.layer.layout).toEqual({ visibility: "visible" });
      expect(result.layer.paint).toEqual({
        "fill-extrusion-color": ["get", "pv-color-fill-extrusion"],
        "fill-extrusion-opacity": 0.75,
        "fill-extrusion-height": ["get", "building_height"],
      });
    });

    it("should correctly handle unit conversion for height (e.g., centimeters to meters)", () => {
      const extrusionLayer: MapLayersPlots = {
        id: "extrusion-source-cm",
        configuration: {
          key: "extrusion-layer-cm-key",
          type: "fill-extrusion",
          name: "Buildings CM",
          color: "#8A2BE2",
          opacity: "100",
          visibility: "true",
          height: "building_height_cm",
          unit: "CM",
        },
      };

      const result = mapFillExtrusionLayerProps(
        extrusionLayer,
        extrusionLayer.id,
      );
      expect(result.layer.paint).toEqual({
        "fill-extrusion-color": ["get", "pv-color-fill-extrusion"],
        "fill-extrusion-opacity": 1,
        "fill-extrusion-height": ["/", ["get", "building_height_cm"], 100],
      });
    });

    it("should use default values for fill-extrusion layer when optional properties are missing", () => {
      const extrusionLayer: MapLayersPlots = {
        id: "extrusion-source-defaults",
        configuration: {
          key: "extrusion-layer-defaults-key",
          type: "fill-extrusion",
          name: "Buildings Default",
          visibility: "true",
          height: "height_prop",
          unit: "M",
        },
      };

      const result = mapFillExtrusionLayerProps(
        extrusionLayer,
        extrusionLayer.id,
      );
      expect(result.layer.layout).toEqual({ visibility: "visible" });
      expect(result.layer.paint).toEqual({
        "fill-extrusion-color": ["get", "pv-color-fill-extrusion"],
        "fill-extrusion-opacity": 1,
        "fill-extrusion-height": ["get", "height_prop"],
      });
    });

    it("should correctly handle numeric height value for fill-extrusion layer", () => {
      const extrusionLayer: MapLayersPlots = {
        id: "extrusion-source-numeric",
        configuration: {
          key: "extrusion-layer-numeric-key",
          type: "fill-extrusion",
          name: "Buildings Numeric",
          color: "#FF6347",
          opacity: "85",
          visibility: "true",
          height: "500",
          unit: "CM",
        },
      };

      const result = mapFillExtrusionLayerProps(
        extrusionLayer,
        extrusionLayer.id,
      );
      expect(result.layer.paint).toEqual({
        "fill-extrusion-color": ["get", "pv-color-fill-extrusion"],
        "fill-extrusion-opacity": 0.85,
        "fill-extrusion-height": 5,
      });
    });
  });
});

describe("mapLayerConfigToLayerProps", () => {
  it.each(["fill", "line", "circle", "symbol", "raster", "fill-extrusion"])(
    'should dispatch to the correct mapper for type "%s"',
    (type) => {
      const layer: MapLayersPlots = {
        id: "source-1",
        configuration: {
          key: "layer-1",
          type,
          name: "Test",
          ...(type === "fill-extrusion" && {
            height: "building_height",
            unit: "M",
          }),
        },
      };
      const result = mapLayerConfigToLayerProps(layer, layer.id);
      expect(result.layer.type).toBe(type);
      expect(result.layer.id).toBe("layer-1");
    },
  );

  it('should handle source-less layer types like "background"', () => {
    const layer: MapLayersPlots = {
      id: "source-1",
      configuration: { key: "bg-layer", type: "background", name: "BG" },
    };
    const result = mapLayerConfigToLayerProps(layer, layer.id);
    expect(result.layer.type).toBe("background");
    expect(result.layer.id).toBe("bg-layer");
    expect(result.layer).not.toHaveProperty("source");
  });

  it("should return a basic layer object for an unknown type", () => {
    const layer: MapLayersPlots = {
      id: "source-1",
      configuration: {
        key: "unknown-layer",
        type: "some-future-type",
        name: "Future",
      },
    };
    const result = mapLayerConfigToLayerProps(layer, layer.id);
    expect(result.layer.type).toBe("some-future-type");
    expect(result.layer.source).toBe("source-1");
  });
});
